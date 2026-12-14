import { useAuth } from './auth/context'

export function MeScreen() {
  const { session, signOut } = useAuth()
  return (
    <>
      <h1>Me</h1>
      <p className="sub">Profile and goals</p>
      <section className="card">
        <h2>Account</h2>
        <p>{session?.user.email ?? 'Signed in'}</p>
      </section>
      <section className="card">
        <h2>Profile</h2>
        <p>Onboarding comes in step 3.</p>
      </section>
      <button className="secondary" type="button" onClick={() => void signOut()}>
        Sign out
      </button>
    </>
  )
}
