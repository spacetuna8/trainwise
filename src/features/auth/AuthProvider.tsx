import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthState } from './context'

/**
 * Email one-time code sign-in. We use a typed code rather than only a magic link because on iPhone a link opens in
 * Safari, which does not share storage with the home-screen app, so the installed app would never see the session.
 */
export function AuthProvider({ client, children }: { client: SupabaseClient; children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    client.auth.getSession().then(({ data }) => {
      if (alive) {
        setSession(data.session)
        setLoading(false)
      }
    })
    const { data } = client.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => {
      alive = false
      data.subscription.unsubscribe()
    }
  }, [client])

  const value = useMemo<AuthState>(
    () => ({
      session,
      loading,
      sendCode: async (email) => {
        const { error } = await client.auth.signInWithOtp({
          email: email.trim(),
          options: { shouldCreateUser: true, emailRedirectTo: window.location.origin + window.location.pathname },
        })
        return error ? error.message : null
      },
      verifyCode: async (email, code) => {
        const { error } = await client.auth.verifyOtp({ email: email.trim(), token: code, type: 'email' })
        return error ? error.message : null
      },
      signOut: async () => {
        await client.auth.signOut()
      },
    }),
    [client, session, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
