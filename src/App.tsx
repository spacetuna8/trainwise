import type { SupabaseClient } from '@supabase/supabase-js'
import { AuthProvider } from './features/auth/AuthProvider'
import { useAuth } from './features/auth/context'
import { SetupNeeded } from './features/auth/SetupNeeded'
import { SignIn } from './features/auth/SignIn'
import { supabase } from './lib/supabase'
import { Shell } from './Shell'

function Gate() {
  const { session, loading } = useAuth()
  if (loading) return <main className="screen auth" aria-busy="true" />
  return session ? <Shell /> : <SignIn />
}

/** `client` is injectable for tests; the app uses the configured Supabase client. */
export default function App({ client = supabase }: { client?: SupabaseClient | null }) {
  if (!client) return <SetupNeeded />
  return (
    <AuthProvider client={client}>
      <Gate />
    </AuthProvider>
  )
}
