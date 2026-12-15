import { clearAllDrafts } from '../train/draftStore'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthState } from './context'

/**
 * Email + password sign-in. It works inside the installed iPhone app (a magic link would open in Safari, which
 * doesn't share storage with the home-screen app) and needs no custom email template, which Supabase only allows
 * with custom SMTP. If sign-up asks for email confirmation, the confirmation link can open anywhere: afterwards
 * the user signs in with their password in the app.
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
      signIn: async (email, password) => {
        const { error } = await client.auth.signInWithPassword({ email: email.trim(), password })
        return error ? error.message : null
      },
      signUp: async (email, password) => {
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin + window.location.pathname },
        })
        if (error) return { error: error.message, needsConfirmation: false }
        return { error: null, needsConfirmation: !data.session }
      },
      signOut: async () => {
        await client.auth.signOut()
        clearAllDrafts()
      },
    }),
    [client, session, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
