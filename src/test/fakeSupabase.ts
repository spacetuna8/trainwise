import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { vi } from 'vitest'

type Row = Record<string, unknown>

/**
 * Minimal stand-in for a Supabase client: auth plus an in-memory table store that supports the query-builder calls
 * the app uses (select, eq, in, not, order, limit, maybeSingle, update, insert, upsert). Password "correct-horse" is the
 * only valid one. Add a table name to `offline` to make every call on it fail, like a dropped connection.
 */
export function fakeSupabase(initial: Session | null = null, opts: { confirmEmail?: boolean; tables?: Record<string, Row[]> } = {}) {
  let session = initial
  const tables: Record<string, Row[]> = { profiles: [], body_measurements: [], targets: [], programs: [], program_days: [], program_exercises: [], workout_sessions: [], set_logs: [], custom_exercises: [], ...structuredClone(opts.tables ?? {}) }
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

  const offline = new Set<string>()
  const from = vi.fn((table: string) => new Query(tables, table, offline))
  return { client: { auth, from } as unknown as SupabaseClient, auth, from, tables, offline }
}

export function blankProfile(id: string): Row {
  return {
    id, display_name: null, time_zone: 'Europe/Berlin', unit_pref: 'metric', birth_date: null, sex: null, height_cm: null,
    activity_level: null, goal: null, goal_weight_kg: null, experience: null, training_weekdays: [], session_minutes: null,
    equipment: [], diet_prefs: [], allergies: [], injuries: null, onboarded_at: null,
  }
}

type Result = { data: unknown; error: { message: string } | null }

class Query implements PromiseLike<Result> {
  private filters: ((r: Row) => boolean)[] = []
  private sort?: { col: string; asc: boolean }
  private max?: number
  private op: 'select' | 'update' | 'insert' | 'delete' = 'select'
  private patch?: Row
  private single = false

  private tables: Record<string, Row[]>
  private table: string
  private offline: Set<string>
  private pending: Row[] = []
  private conflict?: string[]

  constructor(tables: Record<string, Row[]>, table: string, offline: Set<string>) {
    this.tables = tables
    this.table = table
    this.offline = offline
  }

  select() { return this }
  eq(col: string, v: unknown) { this.filters.push((r) => r[col] === v); return this }
  in(col: string, vs: unknown[]) { this.filters.push((r) => vs.includes(r[col])); return this }
  gte(col: string, v: unknown) { this.filters.push((r) => String(r[col]) >= String(v)); return this }
  not(col: string, _op: string, v: unknown) { this.filters.push((r) => r[col] !== v && r[col] !== undefined); return this }
  order(col: string, o?: { ascending?: boolean }) { this.sort = { col, asc: o?.ascending ?? true }; return this }
  limit(n: number) { this.max = n; return this }
  maybeSingle() { this.single = true; return this }
  delete() { this.op = 'delete'; return this }
  update(patch: Row) { this.op = 'update'; this.patch = patch; return this }
  insert(rows: Row | Row[]) {
    this.op = 'insert'
    this.pending = Array.isArray(rows) ? rows : [rows]
    return this
  }
  /** Only the ignoreDuplicates form is supported: rows matching an existing one on the conflict columns are skipped. */
  upsert(rows: Row | Row[], o: { onConflict?: string; ignoreDuplicates?: boolean } = {}) {
    this.insert(rows)
    this.conflict = (o.onConflict ?? 'id').split(',')
    return this
  }

  private run() {
    const rows = this.tables[this.table]
    if (this.op === 'insert') {
      const now = new Date().toISOString()
      for (const row of this.pending) {
        const cols = this.conflict
        if (cols && rows.some((r) => cols.every((c) => r[c] === row[c]))) continue
        rows.push({ id: crypto.randomUUID(), measured_at: now, effective_from: now, started_at: now, active: true, ...row })
      }
      return null
    }
    let hit = rows.filter((r) => this.filters.every((f) => f(r)))
    if (this.op === 'delete') {
      const keep = rows.filter((r) => !this.filters.every((f) => f(r)))
      // Cascade like the database: a deleted program day takes its exercises with it.
      if (this.table === 'program_days') {
        const gone = new Set(hit.map((r) => r.id))
        this.tables.program_exercises = this.tables.program_exercises.filter((e) => !gone.has(e.program_day_id))
      }
      this.tables[this.table] = keep
      return null
    }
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

  then<A, B>(ok?: ((v: Result) => A | PromiseLike<A>) | null, fail?: ((e: unknown) => B | PromiseLike<B>) | null) {
    const r: Result = this.offline.has(this.table) ? { data: null, error: { message: 'Failed to fetch' } } : { data: this.run(), error: null }
    return Promise.resolve(r).then(ok, fail)
  }
}
