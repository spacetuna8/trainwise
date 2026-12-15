import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { vi } from 'vitest'

type Row = Record<string, unknown>

/**
 * Minimal stand-in for a Supabase client: auth plus an in-memory table store that supports the query-builder calls
 * the app uses (select, eq, not, order, limit, maybeSingle, update, insert). Password "correct-horse" is the only
 * valid one.
 */
export function fakeSupabase(initial: Session | null = null, opts: { confirmEmail?: boolean; tables?: Record<string, Row[]> } = {}) {
  let session = initial
  const tables: Record<string, Row[]> = { profiles: [], body_measurements: [], targets: [], programs: [], program_days: [], program_exercises: [], ...structuredClone(opts.tables ?? {}) }
  const listeners = new Set<(e: string, s: Session | null) => void>()
  const emit = (e: string) => listeners.forEach((l) => l(e, session))
  const login = (email: string) => {
    session = { user: { id: 'u1', email } } as unknown as Session
    if (!tables.profiles.some((p) => p.id === 'u1')) tables.profiles.push(blankProfile('u1'))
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

  const from = vi.fn((table: string) => new Query(tables, table))
  return { client: { auth, from } as unknown as SupabaseClient, auth, from, tables }
}

export function blankProfile(id: string): Row {
  return {
    id, display_name: null, time_zone: 'Europe/Berlin', unit_pref: 'metric', birth_date: null, sex: null, height_cm: null,
    activity_level: null, goal: null, goal_weight_kg: null, experience: null, training_weekdays: [], session_minutes: null,
    equipment: [], diet_prefs: [], allergies: [], injuries: null, onboarded_at: null,
  }
}

class Query implements PromiseLike<{ data: unknown; error: null }> {
  private filters: ((r: Row) => boolean)[] = []
  private sort?: { col: string; asc: boolean }
  private max?: number
  private op: 'select' | 'update' | 'insert' = 'select'
  private patch?: Row
  private single = false

  private tables: Record<string, Row[]>
  private table: string

  constructor(tables: Record<string, Row[]>, table: string) {
    this.tables = tables
    this.table = table
  }

  select() { return this }
  eq(col: string, v: unknown) { this.filters.push((r) => r[col] === v); return this }
  in(col: string, vs: unknown[]) { this.filters.push((r) => vs.includes(r[col])); return this }
  not(col: string, _op: string, v: unknown) { this.filters.push((r) => r[col] !== v && r[col] !== undefined); return this }
  order(col: string, o?: { ascending?: boolean }) { this.sort = { col, asc: o?.ascending ?? true }; return this }
  limit(n: number) { this.max = n; return this }
  maybeSingle() { this.single = true; return this }
  update(patch: Row) { this.op = 'update'; this.patch = patch; return this }
  insert(rows: Row | Row[]) {
    this.op = 'insert'
    const now = new Date().toISOString()
    for (const row of Array.isArray(rows) ? rows : [rows])
      this.tables[this.table].push({ id: crypto.randomUUID(), measured_at: now, effective_from: now, started_at: now, active: true, ...row })
    return this
  }

  private run() {
    const rows = this.tables[this.table]
    if (this.op === 'insert') return null
    let hit = rows.filter((r) => this.filters.every((f) => f(r)))
    if (this.op === 'update') {
      hit.forEach((r) => Object.assign(r, this.patch))
      return null
    }
    if (this.sort) {
      const { col, asc } = this.sort
      hit = [...hit].sort((a, b) => (String(a[col]) < String(b[col]) ? -1 : 1) * (asc ? 1 : -1))
    }
    if (this.max != null) hit = hit.slice(0, this.max)
    return this.single ? (hit[0] ? { ...hit[0] } : null) : hit.map((r) => ({ ...r }))
  }

  then<A, B>(ok?: ((v: { data: unknown; error: null }) => A | PromiseLike<A>) | null, fail?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return Promise.resolve({ data: this.run(), error: null as null }).then(ok, fail)
  }
}
