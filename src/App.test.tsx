import type { Session } from '@supabase/supabase-js'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { blankProfile, fakeSupabase } from './test/fakeSupabase'

const signedIn = { user: { id: 'u1', email: 'noah@example.com' } } as unknown as Session
const onboarded = {
  profiles: [
    {
      ...blankProfile('u1'), display_name: 'Noah', birth_date: '2008-03-20', sex: 'male', height_cm: 180, goal: 'cut',
      goal_weight_kg: 75, experience: 'intermediate', activity_level: 'light', training_weekdays: [2, 4, 6],
      session_minutes: 75, equipment: ['Barbell', 'Dumbbells', 'Machines', 'Cables', 'Bench'], onboarded_at: '2026-12-15T06:00:00Z',
    },
  ],
  body_measurements: [{ id: 'm1', user_id: 'u1', weight_kg: 78, measured_at: '2026-12-15T06:00:00Z' }],
}

async function fill(email: string, password: string) {
  fireEvent.change(await screen.findByLabelText('Email'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } })
}

describe('App', () => {
  it('shows setup help when Supabase is not configured', () => {
    render(<App client={null} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Almost there')
  })

  it('signs in with email and password, then shows the tabs', async () => {
    const { client, auth } = fakeSupabase()
    render(<App client={client} />)

    await fill('noah@example.com', 'wrong-pass')
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password')

    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct-horse' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'About you' })).toBeInTheDocument()
    expect(auth.signInWithPassword).toHaveBeenLastCalledWith({ email: 'noah@example.com', password: 'correct-horse' })
  })

  it('rejects a bad email or short new password without calling Supabase', async () => {
    const { client, auth } = fakeSupabase()
    render(<App client={client} />)
    await fill('noah@', 'whatever1')
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Check the email')

    fireEvent.click(screen.getByRole('button', { name: /Create an account/ }))
    await fill('noah@example.com', 'short')
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('8 characters')
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
    expect(auth.signUp).not.toHaveBeenCalled()
  })

  it('creates an account and asks to confirm the email when required', async () => {
    const { client, auth } = fakeSupabase(null, { confirmEmail: true })
    render(<App client={client} />)
    fireEvent.click(await screen.findByRole('button', { name: /Create an account/ }))
    await fill('noah@example.com', 'correct-horse')
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByRole('status')).toHaveTextContent('confirmation link')
    expect(auth.signUp).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('switches tabs and signs out from Me', async () => {
    const { client } = fakeSupabase(signedIn, { tables: onboarded })
    render(<App client={client} />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Me' }))
    expect(screen.getByRole('button', { name: 'Me' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('noah@example.com')).toBeInTheDocument()
    expect(screen.getByText('Tue, Thu, Sat')).toBeInTheDocument()
    expect(screen.getByText('78 kg')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('walks a new user through onboarding and saves profile and weight', async () => {
    const { client, tables } = fakeSupabase(signedIn, { tables: { profiles: [blankProfile('u1')] } })
    render(<App client={client} />)
    const next = () => fireEvent.click(screen.getByRole('button', { name: /Next|Finish/ }))

    expect(await screen.findByRole('heading', { level: 1, name: 'About you' })).toBeInTheDocument()
    next()
    expect(screen.getByText('Add your birth date.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Birth date'), { target: { value: '2008-03-20' } })
    fireEvent.click(screen.getByRole('button', { name: 'Male' }))
    fireEvent.change(screen.getByLabelText('Height (cm)'), { target: { value: '180' } })
    fireEvent.change(screen.getByLabelText('Weight (kg)'), { target: { value: '78,4' } })
    next()

    expect(screen.getByRole('heading', { level: 1, name: 'Your goal' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Lose fat fastest/ }))
    fireEvent.change(screen.getByLabelText(/Goal weight/), { target: { value: '75' } })
    fireEvent.click(screen.getByRole('button', { name: /Intermediate/ }))
    fireEvent.click(screen.getByRole('button', { name: /Lightly active/ }))
    next()

    fireEvent.click(screen.getByRole('button', { name: 'Tue' }))
    fireEvent.click(screen.getByRole('button', { name: 'Thu' }))
    fireEvent.click(screen.getByRole('button', { name: 'Barbell' }))
    next()

    expect(screen.getByRole('heading', { level: 1, name: 'Food and health' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Allergies/), { target: { value: 'peanuts' } })
    next()

    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()
    expect(tables.profiles[0]).toMatchObject({ sex: 'male', height_cm: 180, goal: 'cut', training_weekdays: [2, 4], allergies: ['peanuts'] })
    expect(tables.profiles[0].onboarded_at).toBeTruthy()
    expect(tables.body_measurements).toEqual([expect.objectContaining({ user_id: 'u1', weight_kg: 78.4 })])
    expect(tables.targets).toHaveLength(1)
    expect(tables.targets[0]).toMatchObject({ user_id: 'u1', source: 'auto', sessions_per_week: 2 })
    const kcal = tables.targets[0].calories as number
    expect(screen.getByLabelText('Daily targets')).toHaveTextContent(`${kcal.toLocaleString('en')} kcal`)
  })

  it('edits the profile without adding a duplicate weigh-in', async () => {
    const { client, tables } = fakeSupabase(signedIn, { tables: onboarded })
    render(<App client={client} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Me' }))
    fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }))
    expect(screen.getByLabelText('Weight (kg)')).toHaveValue('78')
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: /Next|Finish/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Noah' })).toBeInTheDocument()
    expect(tables.body_measurements).toHaveLength(1)
    // Targets did not exist yet, so one version is created; saving again unchanged adds nothing.
    expect(tables.targets).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }))
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: /Next|Finish/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Noah' })).toBeInTheDocument()
    expect(tables.targets).toHaveLength(1)
    expect(screen.getByText('How your targets are worked out')).toBeInTheDocument()
  })

  it('defaults to the current routine, starts it, and can switch program', async () => {
    const { client, tables } = fakeSupabase(signedIn, { tables: onboarded })
    render(<App client={client} />)
    expect(await screen.findByText('Open Train to start your program.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Train' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Pick your program' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /My current routine/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('region', { name: 'Day 1 Push' })).toHaveTextContent('Incline Bench Press')
    expect(screen.getByRole('region', { name: 'Day 4 Legs' })).toHaveTextContent('Bulgarian Split Squat')

    // The other options preview too.
    fireEvent.click(screen.getByRole('button', { name: /Full body 3/ }))
    expect(screen.getByRole('region', { name: 'Tue Full Body A' })).toHaveTextContent('Back Squat')
    fireEvent.click(screen.getByRole('button', { name: /My current routine/ }))

    fireEvent.click(screen.getByRole('button', { name: 'Start this program' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Train' })).toBeInTheDocument()
    expect(tables.programs).toHaveLength(1)
    expect(tables.programs[0]).toMatchObject({ template_key: 'ppl-shoulder-abs', schedule: 'rotation', active: true })
    expect(tables.program_days.map((d) => d.name)).toEqual(['Push', 'Pull', 'Shoulders & Abs', 'Legs'])
    expect(tables.program_days.every((d) => d.weekday === null)).toBe(true)
    expect(tables.program_exercises).toHaveLength(32)

    fireEvent.click(screen.getByRole('button', { name: 'Change program' }))
    fireEvent.click(screen.getByRole('button', { name: /Upper \/ Lower 4/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Switch to this program' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Train' })).toBeInTheDocument()
    expect(tables.programs).toHaveLength(2)
    expect(tables.programs.filter((p) => p.active)).toEqual([expect.objectContaining({ template_key: 'upper-lower-4' })])

    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(screen.getByRole('region', { name: "Today's workout" })).toHaveTextContent(/Upper|Lower|Rest day/)
  })
})
