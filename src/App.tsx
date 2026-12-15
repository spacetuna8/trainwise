import type { SupabaseClient } from '@supabase/supabase-js'
import { AuthProvider } from './features/auth/AuthProvider'
import { useAuth } from './features/auth/context'
import { SetupNeeded } from './features/auth/SetupNeeded'
import { SignIn } from './features/auth/SignIn'
import { ProfileGate } from './features/profile/ProfileGate'
import { WorkoutProvider } from './features/train/WorkoutProvider'
import { supabase } from './lib/supabase'
import { Shell } from './Shell'

function Gate({ client }: { client: SupabaseClient }) {
  const { session, loading } = useAuth()
  if (loading) return <main className="screen auth" aria-busy="true" />
  if (!session) return <SignIn />
  return (
    <ProfileGate key={session.user.id} client={client} userId={session.user.id}>
      <WorkoutProvider client={client} userId={session.user.id}>
        <Shell />
      </WorkoutProvider>
    </ProfileGate>
  )
}

/** `client` is injectable for tests; the app uses the configured Supabase client. */
export default function App({ client = supabase }: { client?: SupabaseClient | null }) {
  if (!client) return <SetupNeeded />
  return (
    <AuthProvider client={client}>
      <Gate client={client} />
    </AuthProvider>
  )
}
