import type { Session } from '@supabase/supabase-js'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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
    fireEvent.click(screen.getByRole('button', { name: /^Lose fat/ }))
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
    expect(await screen.findByRole('heading', { name: 'No routines yet' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Routines' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Pick your program' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /My current routine/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('region', { name: 'Day 1 Push' })).toHaveTextContent('Incline Bench Press')
    expect(screen.getByRole('region', { name: 'Day 4 Legs' })).toHaveTextContent('Bulgarian Split Squat')

    // The other options preview too.
    fireEvent.click(screen.getByRole('button', { name: /Full body 3/ }))
    expect(screen.getByRole('region', { name: 'Tue Full Body A' })).toHaveTextContent('Back Squat')
    fireEvent.click(screen.getByRole('button', { name: /My current routine/ }))

    fireEvent.click(screen.getByRole('button', { name: 'Start this program' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Routines' })).toBeInTheDocument()
    expect(tables.programs).toHaveLength(1)
    expect(tables.programs[0]).toMatchObject({ template_key: 'ppl-shoulder-abs', schedule: 'rotation', active: true })
    expect(tables.program_days.map((d) => d.name)).toEqual(['Push', 'Pull', 'Shoulders & Abs', 'Legs'])
    expect(tables.program_days.every((d) => d.weekday === null)).toBe(true)
    expect(tables.program_exercises).toHaveLength(32)

    fireEvent.click(screen.getByRole('button', { name: 'Change program' }))
    fireEvent.click(screen.getByRole('button', { name: /Upper \/ Lower 4/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Switch to this program' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Routines' })).toBeInTheDocument()
    expect(tables.programs).toHaveLength(2)
    expect(tables.programs.filter((p) => p.active)).toEqual([expect.objectContaining({ template_key: 'upper-lower-4' })])

    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(screen.getByRole('region', { name: 'Next workout' })).toHaveTextContent(/Upper|Lower/)
  })

  const ex = (id: string, day: string, position: number, slug: string) => ({
    id, user_id: 'u1', program_day_id: day, position, exercise_slug: slug, sets: 2, rep_min: 8, rep_max: 12, target_rpe: 8, rest_s: 90,
  })
  const withProgram = {
    ...onboarded,
    programs: [{ id: 'p1', user_id: 'u1', name: 'My routine', template_key: 'ppl-shoulder-abs', schedule: 'rotation', active: true, started_at: '2026-12-01T00:00:00Z' }],
    program_days: [
      { id: 'd1', user_id: 'u1', program_id: 'p1', position: 0, name: 'Push', weekday: null },
      { id: 'd2', user_id: 'u1', program_id: 'p1', position: 1, name: 'Pull', weekday: null },
    ],
    program_exercises: [ex('e1', 'd1', 0, 'bench-press'), ex('e2', 'd2', 0, 'lat-pulldown')],
    // Last session: Push, so Pull is next. Lat pulldown 50 kg × 12 × 2 last time, so the suggestion goes up.
    workout_sessions: [{ id: 's0', user_id: 'u1', program_id: 'p1', program_day_id: 'd1', day_name: 'Push', day_position: 0, started_at: '2026-12-12T16:00:00Z' }],
    set_logs: [
      { id: 'l1', user_id: 'u1', session_id: 'sx', exercise_slug: 'lat-pulldown', set_no: 1, weight_kg: '50.00', reps: 12, rpe: '8.0', is_warmup: false, logged_at: '2026-12-10T16:00:00Z' },
      { id: 'l2', user_id: 'u1', session_id: 'sx', exercise_slug: 'lat-pulldown', set_no: 2, weight_kg: '50.00', reps: 12, rpe: '8.0', is_warmup: false, logged_at: '2026-12-10T16:05:00Z' },
    ],
  }

  it('logs a workout with RPE, suggests the next weight and advances the rotation', async () => {
    const { client, tables } = fakeSupabase(signedIn, { tables: withProgram })
    render(<App client={client} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Routines' }))
    const pull = screen.getByRole('region', { name: 'Pull' })
    expect(pull).toHaveTextContent('NEXT')
    expect(screen.getByRole('region', { name: 'Push' })).toHaveTextContent('LAST')
    fireEvent.click(within(pull).getByRole('button', { name: 'Start Pull' }))

    const card = await screen.findByRole('region', { name: 'Lat Pulldown' })
    expect(card).toHaveTextContent('2×8–12 · 1:30')
    expect(card).toHaveTextContent('PREV')
    expect(card).toHaveTextContent('150×12')
    expect(card).toHaveTextContent(/go up to 52.5 kg/)
    expect(within(card).getByLabelText('Lat Pulldown set 1 weight in kg')).toHaveValue('52.5')

    expect(within(card).getByLabelText('Lat Pulldown set 1 reps')).toHaveValue('8') // back to the bottom of the range
    fireEvent.change(within(card).getByLabelText('Lat Pulldown set 1 reps'), { target: { value: '11' } })
    fireEvent.click(within(card).getByRole('button', { name: 'Lat Pulldown set 1 done' }))
    expect(screen.getByRole('timer', { name: 'Rest timer' })).toHaveTextContent(/REST · NEXTLat Pulldown · set 2(1:30|1:29)/)
    fireEvent.click(within(within(card).getByRole('group', { name: 'Lat Pulldown set 1 RPE' })).getByRole('button', { name: '8.5' }))
    expect(card).toHaveTextContent('New best')
    fireEvent.change(within(card).getByLabelText('Lat Pulldown set 2 reps'), { target: { value: '9' } })
    fireEvent.click(within(card).getByRole('button', { name: 'Lat Pulldown set 2 done' }))

    fireEvent.click(screen.getByRole('button', { name: 'Finish workout' }))
    expect(await screen.findByText('SESSION COMPLETE')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Workout summary' })).toHaveTextContent(/SETS2/)
    expect(screen.getByText('▲ Lat Pulldown')).toBeInTheDocument()
    expect(screen.getByText('52.5×11 @8.5, 52.5×9')).toBeInTheDocument()
    expect(screen.getByText(/of 3 this week/)).toBeInTheDocument()

    const session = tables.workout_sessions.find((s) => s.id !== 's0')!
    expect(session).toMatchObject({ program_id: 'p1', program_day_id: 'd2', day_name: 'Pull', day_position: 1 })
    const sets = tables.set_logs.filter((l) => l.session_id === session.id)
    expect(sets.map((l) => [l.set_no, l.weight_kg, l.reps, l.rpe])).toEqual([[1, 52.5, 11, 8.5], [2, 52.5, 9, null]])
    expect(localStorage.length).toBe(0)

    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Routines' }))
    // Pull done, so the rotation wraps back to Push.
    expect(screen.getByRole('region', { name: 'Push' })).toHaveTextContent('NEXT')
  })

  it('shows Today like GymTracker: next session with weights, week, bodyweight log, sets per muscle', async () => {
    const { client, tables } = fakeSupabase(signedIn, { tables: withProgram })
    render(<App client={client} />)
    const hero = await screen.findByRole('region', { name: 'Next workout' })
    expect(hero).toHaveTextContent('Pull')
    expect(hero).toHaveTextContent('Lat Pulldown2×8–1252.5') // goes up from 50 kg
    expect(within(hero).getByRole('button', { name: 'Start Push' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'This week' })).toHaveTextContent(/THIS WEEK · \d OF 3/)
    expect(screen.getByRole('region', { name: 'Sets per muscle' })).toHaveTextContent('Chest')

    fireEvent.change(screen.getByLabelText('Bodyweight in kg'), { target: { value: '12' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log bodyweight' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('between 30 and 300')
    fireEvent.change(screen.getByLabelText('Bodyweight in kg'), { target: { value: '77,4' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log bodyweight' }))
    await screen.findByText('77.4')
    expect(tables.body_measurements.at(-1)).toMatchObject({ user_id: 'u1', weight_kg: 77.4 })
  })

  it('reorders routines and keeps the rotation on the right day', async () => {
    const { client, tables } = fakeSupabase(signedIn, { tables: withProgram })
    render(<App client={client} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Routines' }))
    fireEvent.click(screen.getByRole('button', { name: 'Move Pull up' }))
    await screen.findByRole('button', { name: 'Move Push up' })
    expect(Object.fromEntries(tables.program_days.map((d) => [d.name, d.position]))).toEqual({ Push: 1, Pull: 0 })
    // Push was done last, so Pull (now first) is still next.
    expect(screen.getByRole('region', { name: 'Pull' })).toHaveTextContent('NEXT')
  })

  it('logs warm-ups, deletes sets, and can step back to Today mid-workout', async () => {
    const { client, tables } = fakeSupabase(signedIn, { tables: withProgram })
    render(<App client={client} />)
    fireEvent.click(within(await screen.findByRole('region', { name: 'Next workout' })).getByRole('button', { name: /Start session/ }))
    const card = await screen.findByRole('region', { name: 'Lat Pulldown' })
    fireEvent.click(within(card).getByRole('button', { name: 'Lat Pulldown set 1: warm-up' }))
    expect(card).toHaveTextContent('1×8–12 + 1W')
    fireEvent.change(within(card).getByLabelText('Lat Pulldown warm-up set weight in kg'), { target: { value: '30' } })
    fireEvent.click(within(card).getByRole('button', { name: 'Lat Pulldown warm-up set done' }))
    fireEvent.click(within(card).getByRole('button', { name: 'Lat Pulldown set 1 done' }))
    fireEvent.click(within(card).getByRole('button', { name: '+ SET' }))
    fireEvent.click(within(card).getByRole('button', { name: 'Delete Lat Pulldown set 2' }))

    fireEvent.click(screen.getByRole('button', { name: 'Back to Today' }))
    const active = screen.getByRole('region', { name: 'Workout in progress' })
    expect(active).toHaveTextContent('2/2 SETS')
    fireEvent.click(within(active).getByRole('button', { name: /Resume session/ }))

    fireEvent.click(await screen.findByRole('button', { name: 'Finish workout' }))
    expect(await screen.findByText('SESSION COMPLETE')).toBeInTheDocument()
    const rows = tables.set_logs.filter((l) => l.session_id !== 'sx')
    expect(rows.map((l) => [l.set_no, l.weight_kg, l.is_warmup])).toEqual([[1, 30, true], [2, 52.5, false]])
  })

  it('logs sets one at a time in the Focus view', async () => {
    const { client, tables } = fakeSupabase(signedIn, { tables: withProgram })
    render(<App client={client} />)
    fireEvent.click(within(await screen.findByRole('region', { name: 'Next workout' })).getByRole('button', { name: /Start session/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'FOCUS' }))
    expect(screen.getByText('EXERCISE 1/1 · SET 1/2')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'More weight' })) // 52.5 → 55
    fireEvent.click(screen.getByRole('button', { name: 'More reps' })) // 8 → 9
    fireEvent.click(screen.getByRole('button', { name: /Log set 1/ }))
    expect(screen.getByRole('timer', { name: 'Rest timer' })).toHaveTextContent(/REST1:(30|29)UP NEXTLat Pulldown · set 2/)
    expect(JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k !== 'trainwise-logger-mode')!)!).rest.total).toBe(90)
    fireEvent.click(screen.getByRole('button', { name: 'SKIP' }))
    expect(screen.queryByRole('timer')).toBeNull()
    fireEvent.click(within(screen.getByRole('group', { name: 'Lat Pulldown last set RPE' })).getByRole('button', { name: '9' }))
    expect(screen.getByText('✓ 55×9 @9')).toBeInTheDocument()
    expect(screen.getByText('EXERCISE 1/1 · SET 2/2')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Log set 2/ }))
    fireEvent.click(screen.getByRole('button', { name: /Finish session/ }))
    expect(await screen.findByText('SESSION COMPLETE')).toBeInTheDocument()
    const rows = tables.set_logs.filter((l) => l.session_id !== 'sx')
    expect(rows.map((l) => [l.weight_kg, l.reps, l.rpe])).toEqual([[55, 9, 9], [55, 8, null]])
  })

  it('edits, adds and deletes routines', async () => {
    const { client, tables } = fakeSupabase(signedIn, { tables: withProgram })
    render(<App client={client} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Routines' }))

    // Edit Push: one more set, add a curl, save.
    fireEvent.click(screen.getByRole('button', { name: 'Edit Push' }))
    const editor = screen.getByRole('dialog', { name: 'Edit routine' })
    fireEvent.click(within(within(editor).getByRole('region', { name: 'Bench Press' })).getByRole('button', { name: 'More sets' }))
    fireEvent.change(within(editor).getByLabelText('Find an exercise'), { target: { value: 'cable curl' } })
    fireEvent.click(within(editor).getByRole('button', { name: '+ Cable Curl' }))
    fireEvent.click(within(editor).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const push = tables.program_exercises.filter((e) => e.program_day_id === 'd1')
    expect(push.map((e) => [e.position, e.exercise_slug, e.sets])).toEqual([[0, 'bench-press', 3], [1, 'cable-curl', 3]])
    expect(screen.getByRole('region', { name: 'Push' })).toHaveTextContent('Cable Curl')

    // A new routine needs a name and an exercise.
    fireEvent.click(screen.getByRole('button', { name: '+ New routine' }))
    const fresh = screen.getByRole('dialog', { name: 'New routine' })
    fireEvent.click(within(fresh).getByRole('button', { name: 'Save' }))
    expect(within(fresh).getByRole('alert')).toHaveTextContent('name')
    fireEvent.change(within(fresh).getByLabelText('Routine name'), { target: { value: 'Legs' } })
    fireEvent.change(within(fresh).getByLabelText('Find an exercise'), { target: { value: 'back squat' } })
    fireEvent.click(within(fresh).getByRole('button', { name: '+ Back Squat' }))
    fireEvent.click(within(fresh).getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('region', { name: 'Legs' })).toHaveTextContent('Back Squat')
    expect(tables.program_days.find((d) => d.name === 'Legs')).toMatchObject({ program_id: 'p1', position: 2 })

    // An exercise that isn't in the library: create it.
    fireEvent.click(screen.getByRole('button', { name: 'Edit Legs' }))
    const legs = screen.getByRole('dialog', { name: 'Edit routine' })
    fireEvent.change(within(legs).getByLabelText('Find an exercise'), { target: { value: 'Pendulum Squat' } })
    fireEvent.click(within(legs).getByRole('button', { name: '+ Create “Pendulum Squat”' }))
    fireEvent.click(within(within(legs).getByRole('group', { name: 'Muscle' })).getByRole('button', { name: 'Quads' }))
    fireEvent.click(within(legs).getByRole('button', { name: 'Create and add' }))
    expect(await within(legs).findByRole('region', { name: 'Pendulum Squat' })).toBeInTheDocument()
    fireEvent.click(within(legs).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.getByRole('region', { name: 'Legs' })).toHaveTextContent('Pendulum Squat'))
    const own = tables.custom_exercises[0]
    expect(own).toMatchObject({ user_id: 'u1', name: 'Pendulum Squat', muscle: 'Quads', bodyweight: false })
    expect(tables.program_exercises.some((e) => e.exercise_slug === `custom-${own.id}`)).toBe(true)

    // Delete Pull: the others close the gap.
    fireEvent.click(screen.getByRole('button', { name: 'Edit Pull' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete routine' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete Pull' }))
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Pull' })).toBeNull())
    expect(tables.program_days.map((d) => [d.name, d.position])).toEqual([['Push', 0], ['Legs', 1]])
    expect(tables.program_exercises.some((e) => e.program_day_id === 'd2')).toBe(false)
  })

  it('keeps the workout on the phone when offline and saves it once, when back online', async () => {
    const { client, tables, offline } = fakeSupabase(signedIn, { tables: withProgram })
    const first = render(<App client={client} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Routines' }))
    fireEvent.click(within(screen.getByRole('region', { name: 'Push' })).getByRole('button', { name: 'Start Push' }))
    const card = await screen.findByRole('region', { name: 'Bench Press' })
    fireEvent.change(within(card).getByLabelText('Bench Press set 1 weight in kg'), { target: { value: '60' } })
    fireEvent.click(within(card).getByRole('button', { name: 'Bench Press set 1 done' }))

    // Closing the app mid-workout keeps it.
    first.unmount()
    render(<App client={client} />)
    const again = await screen.findByRole('region', { name: 'Bench Press' })
    expect(within(again).getByLabelText('Bench Press set 1 weight in kg')).toHaveValue('60')

    offline.add('workout_sessions')
    fireEvent.click(screen.getByRole('button', { name: 'Finish workout' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/safe on this phone/)
    expect(tables.workout_sessions).toHaveLength(1)

    offline.delete('workout_sessions')
    await act(async () => {
      window.dispatchEvent(new Event('online'))
    })
    expect(await screen.findByText('SESSION COMPLETE')).toBeInTheDocument()
    expect(tables.workout_sessions).toHaveLength(2)
    expect(tables.set_logs.filter((l) => l.exercise_slug === 'bench-press')).toHaveLength(1)
  })
})

