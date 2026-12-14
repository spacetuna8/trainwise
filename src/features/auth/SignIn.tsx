import { useState, type FormEvent } from 'react'
import { isPlausibleEmail, normalizeCode } from '../../lib/email'
import { useAuth } from './context'

export function SignIn() {
  const { sendCode, verifyCode } = useAuth()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [stage, setStage] = useState<'email' | 'code'>('email')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onEmail(e: FormEvent) {
    e.preventDefault()
    if (!isPlausibleEmail(email)) return setError('Check the email address.')
    setBusy(true)
    setError(null)
    const err = await sendCode(email)
    setBusy(false)
    if (err) setError(err)
    else setStage('code')
  }

  async function onCode(e: FormEvent) {
    e.preventDefault()
    if (code.length < 6) return setError('Enter the code from the email.')
    setBusy(true)
    setError(null)
    const err = await verifyCode(email, code)
    setBusy(false)
    if (err) setError(err)
  }

  return (
    <main className="screen auth">
      <h1>Trainwise</h1>
      <p className="sub">Your personal coach. Sign in to sync your training across devices.</p>

      {stage === 'email' ? (
        <form className="card form" onSubmit={onEmail} noValidate>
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
          <button className="primary" type="submit" disabled={busy}>
            {busy ? 'Sending…' : 'Send sign-in code'}
          </button>
        </form>
      ) : (
        <form className="card form" onSubmit={onCode}>
          <label htmlFor="code">Code sent to {email.trim()}</label>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(normalizeCode(e.target.value))}
            placeholder="123456"
          />
          <button className="primary" type="submit" disabled={busy}>
            {busy ? 'Checking…' : 'Sign in'}
          </button>
          <button className="link" type="button" onClick={() => (setStage('email'), setCode(''), setError(null))}>
            Use a different email
          </button>
        </form>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </main>
  )
}
