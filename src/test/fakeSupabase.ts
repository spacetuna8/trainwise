import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { vi } from 'vitest'

/** Minimal stand-in for the auth part of a Supabase client. Password "correct-horse" is the only valid one. */
export function fakeSupabase(initial: Session | null = null, opts: { confirmEmail?: boolean } = {}) {
  let session = initial
  const listeners = new Set<(e: string, s: Session | null) => void>()
  const emit = (e: string) => listeners.forEach((l) => l(e, session))
  const login = (email: string) => {
    session = { user: { id: 'u1', email } } as unknown as Session
    emit('SIGNED_IN')
  }

  const auth = {
    getSession: vi.fn(async () => ({ data: { session }, error: null })),
    onAuthStateChange: vi.fn((cb: (e: string, s: Session | null) => void) => {
      listeners.add(cb)
      return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } }
    }),
    signInWithPassword: vi.fn(async ({ email, password }: { email: string; password: string }) => {
      if (password !== 'correct-horse') return { data: {}, error: { message: 'Invalid login credentials' } }
      login(email)
      return { data: { session }, error: null }
    }),
    signUp: vi.fn(async ({ email }: { email: string; password: string }) => {
      if (opts.confirmEmail) return { data: { session: null, user: { id: 'u1' } }, error: null }
      login(email)
      return { data: { session, user: { id: 'u1' } }, error: null }
    }),
    signOut: vi.fn(async () => {
      session = null
      emit('SIGNED_OUT')
      return { error: null }
    }),
  }
  return { client: { auth } as unknown as SupabaseClient, auth }
}
