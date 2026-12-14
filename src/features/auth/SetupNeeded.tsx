export function SetupNeeded() {
  return (
    <main className="screen auth">
      <h1>Almost there</h1>
      <p className="sub">Trainwise needs its Supabase settings.</p>
      <section className="card">
        <h2>For developers</h2>
        <p>
          Copy <code>.env.example</code> to <code>.env.local</code>, add the publishable key, then restart{' '}
          <code>npm run dev</code>.
        </p>
      </section>
    </main>
  )
}
