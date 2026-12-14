import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { vi } from 'vitest'

/** Minimal stand-in for the auth part of a Supabase client. */
export function fakeSupabase(initial: Session | null = null) {
  let session = initial
  const listeners = new Set<(e: string, s: Session | null) => void>()
  const emit = (e: string) => listeners.forEach((l) => l(e, session))

  const auth = {
    getSession: vi.fn(async () => ({ data: { session }, error: null })),
    onAuthStateChange: vi.fn((cb: (e: string, s: Session | null) => void) => {
      listeners.add(cb)
      return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } }
    }),
    signInWithOtp: vi.fn(async () => ({ data: {}, error: null })),
    verifyOtp: vi.fn(async ({ email, token }: { email: string; token: string }) => {
      if (token !== '123456') return { data: {}, error: { message: 'Token has expired or is invalid' } }
      session = { user: { id: 'u1', email } } as unknown as Session
      emit('SIGNED_IN')
      return { data: { session }, error: null }
    }),
    signOut: vi.fn(async () => {
      session = null
      emit('SIGNED_OUT')
      return { error: null }
    }),
  }
  return { client: { auth } as unknown as SupabaseClient, auth }
}
