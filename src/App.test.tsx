import type { Session } from '@supabase/supabase-js'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { fakeSupabase } from './test/fakeSupabase'

const signedIn = { user: { id: 'u1', email: 'noah@example.com' } } as unknown as Session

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
    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()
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
    const { client } = fakeSupabase(signedIn)
    render(<App client={client} />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Me' }))
    expect(screen.getByRole('button', { name: 'Me' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('noah@example.com')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
  })
})
