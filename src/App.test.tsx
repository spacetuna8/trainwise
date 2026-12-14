import type { Session } from '@supabase/supabase-js'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { fakeSupabase } from './test/fakeSupabase'

const signedIn = { user: { id: 'u1', email: 'noah@example.com' } } as unknown as Session

describe('App', () => {
  it('shows setup help when Supabase is not configured', () => {
    render(<App client={null} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Almost there')
  })

  it('signs in with an email code, then shows the tabs', async () => {
    const { client, auth } = fakeSupabase()
    render(<App client={client} />)

    fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'noah@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send sign-in code' }))
    expect(auth.signInWithOtp).toHaveBeenCalledWith(expect.objectContaining({ email: 'noah@example.com' }))

    const code = await screen.findByLabelText(/Code sent to/)
    fireEvent.change(code, { target: { value: '000000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('invalid')

    fireEvent.change(code, { target: { value: '123 456' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()
  })

  it('rejects an obviously wrong email without calling Supabase', async () => {
    const { client, auth } = fakeSupabase()
    render(<App client={client} />)
    fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'noah@' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send sign-in code' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Check the email')
    expect(auth.signInWithOtp).not.toHaveBeenCalled()
  })

  it('switches tabs and signs out from Me', async () => {
    const { client } = fakeSupabase(signedIn)
    render(<App client={client} />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Me' }))
    expect(screen.getByRole('button', { name: 'Me' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('noah@example.com')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(await screen.findByRole('button', { name: 'Send sign-in code' })).toBeInTheDocument()
  })
})
