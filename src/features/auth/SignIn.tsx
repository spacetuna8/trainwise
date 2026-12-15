import { useState, type FormEvent } from 'react'
import { isPlausibleEmail, passwordProblem } from '../../lib/email'
import { useAuth } from './context'

type Mode = 'signin' | 'signup'

export function SignIn() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (!isPlausibleEmail(email)) return setError('Check the email address.')
    if (mode === 'signup') {
      const weak = passwordProblem(password)
      if (weak) return setError(weak)
    } else if (!password) {
      return setError('Enter your password.')
    }

    setBusy(true)
    if (mode === 'signin') {
      const err = await signIn(email, password)
      if (err) setError(err === 'Invalid login credentials' ? 'Wrong email or password.' : err)
    } else {
      const res = await signUp(email, password)
      if (res.error) setError(res.error)
      else if (res.needsConfirmation) {
        setNotice(`We sent a confirmation link to ${email.trim()}. Open it, then come back and sign in.`)
        setMode('signin')
      }
    }
    setBusy(false)
  }

  const switchTo = (m: Mode) => {
    setMode(m)
    setError(null)
    setNotice(null)
  }

  return (
    <main className="screen auth">
      <h1>Trainwise</h1>
      <p className="sub">Your personal coach. Sign in to sync your training across devices.</p>

      <form className="card form" onSubmit={onSubmit} noValidate>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="primary" type="submit" disabled={busy}>
          {busy ? 'One moment…' : mode === 'signin' ? 'Sign in' : 'Create account'}
        </button>
        <button className="link" type="button" onClick={() => switchTo(mode === 'signin' ? 'signup' : 'signin')}>
          {mode === 'signin' ? 'New here? Create an account' : 'Have an account? Sign in'}
        </button>
      </form>

      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </main>
  )
}
