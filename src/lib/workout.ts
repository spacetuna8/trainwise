// The in-progress workout ("draft") and how it is built from the program and past sets. Pure and unit-tested.
// The draft lives on the phone (localStorage) until it is saved, so a weak gym signal never loses a set.

import { exerciseBySlug } from './exercises'
import { deload, e1rm, isStalled, nextRotationIndex, suggestNext, type SetResult, type Suggestion } from './progression'

/** One logged set as read back from the database. */
export type HistorySet = {
  session_id: string
  exercise_slug: string
  set_no: number
  weight_kg: number
  reps: number
  rpe: number | null
  is_warmup: boolean
  logged_at: string
}

export type PlannedExercise = { exercise_slug: string; sets: number; rep_min: number; rep_max: number; target_rpe: number; rest_s: number }
export type PlannedDay = { id: string | null; position: number; name: string; exercises: PlannedExercise[] }

/** Weight and reps are kept as typed (strings) so editing never fights the keyboard; parsed on save. */
export type DraftSet = { weight: string; reps: string; rpe: number | null; done_at: string | null; /** Warm-up: logged, but not used for bests, suggestions or weekly sets. */ wu?: boolean }

export type DraftExercise = Omit<PlannedExercise, 'sets'> & {
  position: number
  planned_sets: number
  suggestion: Suggestion | null
  /** Sets from the last session, for "Last time: …". */
  last: SetResult[]
  /** Best estimated 1RM before today; 0 when there is no history. */
  best_e1rm: number
  /** Shown when the lift has stalled: a lighter week the user can take or skip. */
  deload: { weight_kg: number; sets: number } | null
  sets: DraftSet[]
}

export type Draft = {
  v: 1
  id: string
  program_id: string | null
  program_day_id: string | null
  day_name: string
  day_position: number | null
  started_at: string
  finished_at: string | null
  exercises: DraftExercise[]
  /** Rest timer (epoch ms end, total seconds), kept with the draft so it survives leaving the app. */
  rest?: { end: number; total: number } | null
}

export const RPE_CHOICES = [6, 7, 7.5, 8, 8.5, 9, 9.5, 10]
/** Matches the database check on set_no. */
export const MAX_SETS = 20

/** Past working sets of one exercise grouped by session, oldest session first. */
export function sessionsOf(history: HistorySet[], slug: string): HistorySet[][] {
  const bySession = new Map<string, HistorySet[]>()
  for (const s of history) {
    if (s.exercise_slug !== slug || s.is_warmup) continue
    const list = bySession.get(s.session_id) ?? []
    list.push(s)
    bySession.set(s.session_id, list)
  }
  const latest = (l: HistorySet[]) => l.reduce((m, s) => (s.logged_at > m ? s.logged_at : m), '')
  return [...bySession.values()]
    .map((l) => [...l].sort((a, b) => a.set_no - b.set_no))
    .sort((a, b) => (latest(a) < latest(b) ? -1 : 1))
}

const bestOf = (sets: SetResult[]) => sets.reduce((m, s) => Math.max(m, e1rm(s.weight_kg, s.reps, s.rpe)), 0)
const fmt = (n: number) => String(Math.round(n * 100) / 100)

export function buildDraft(opts: {
  id: string
  programId: string | null
  day: PlannedDay
  history: HistorySet[]
  now: Date
}): Draft {
  const exercises = opts.day.exercises.map((ex, position): DraftExercise => {
    const sessions = sessionsOf(opts.history, ex.exercise_slug)
    const last: SetResult[] = (sessions.at(-1) ?? []).map(({ weight_kg, reps, rpe }) => ({ weight_kg, reps, rpe }))
    const suggestion = suggestNext({
      last,
      rep_min: ex.rep_min,
      rep_max: ex.rep_max,
      target_rpe: ex.target_rpe,
      lower: exerciseBySlug(ex.exercise_slug)?.lower ?? false,
    })
    const bests = sessions.map(bestOf)
    const stalled = isStalled(bests)
    const set: DraftSet = { weight: suggestion ? fmt(suggestion.weight_kg) : '', reps: String(suggestion?.reps ?? ex.rep_min), rpe: null, done_at: null }
    const { sets: planned_sets, ...rest } = ex
    return {
      ...rest,
      position,
      planned_sets,
      suggestion,
      last,
      best_e1rm: Math.max(0, ...bests),
      // From last session's top weight, not the (possibly increased) suggestion.
      deload: stalled && last.length ? deload(Math.max(...last.map((x) => x.weight_kg)), ex.sets) : null,
      sets: Array.from({ length: ex.sets }, () => ({ ...set })),
    }
  })
  return {
    v: 1,
    id: opts.id,
    program_id: opts.programId,
    program_day_id: opts.day.id,
    day_name: opts.day.name,
    day_position: opts.day.position,
    started_at: opts.now.toISOString(),
    finished_at: null,
    exercises,
  }
}

/** Takes the lighter week for one exercise: lower weight, one set fewer. */
export function applyDeload(ex: DraftExercise): DraftExercise {
  if (!ex.deload) return ex
  const { weight_kg, sets } = ex.deload
  const template = { ...ex.sets[0], weight: fmt(weight_kg) }
  return { ...ex, deload: null, sets: Array.from({ length: sets }, (_, i) => (ex.sets[i]?.done_at ? ex.sets[i] : { ...template })) }
}

export function parseWeight(s: string): number | null {
  const n = Number(s.trim().replace(',', '.'))
  return s.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= 1000 ? Math.round(n * 100) / 100 : null
}
export function parseReps(s: string): number | null {
  const n = Number(s.trim())
  return s.trim() !== '' && Number.isInteger(n) && n >= 0 && n <= 100 ? n : null
}

/** A done set counts when weight and reps are valid. */
export function setResult(s: DraftSet): SetResult | null {
  const w = parseWeight(s.weight)
  const r = parseReps(s.reps)
  return s.done_at && w != null && r != null && r > 0 ? { weight_kg: w, reps: r, rpe: s.rpe } : null
}

/** True when this set beats every earlier estimated 1RM for the exercise (needs some history). */
export function isPb(ex: DraftExercise, s: DraftSet): boolean {
  if (s.wu) return false
  const r = setResult(s)
  return r != null && ex.best_e1rm > 0 && e1rm(r.weight_kg, r.reps, r.rpe) > ex.best_e1rm
}

export type SetRow = {
  exercise_slug: string
  position: number
  set_no: number
  weight_kg: number
  reps: number
  rpe: number | null
  is_warmup: boolean
  logged_at: string
}

/** Rows to store: only done, valid sets, numbered 1..n per exercise. */
export function toSetRows(d: Draft): SetRow[] {
  return d.exercises.flatMap((ex) => {
    let n = 0
    return ex.sets.flatMap((s) => {
      const r = setResult(s)
      if (!r) return []
      n += 1
      return [{ exercise_slug: ex.exercise_slug, position: ex.position, set_no: n, weight_kg: r.weight_kg, reps: r.reps, rpe: r.rpe, is_warmup: Boolean(s.wu), logged_at: s.done_at! }]
    })
  })
}

export function summarize(d: Draft): { sets: number; volume_kg: number; pbs: number; exercises: number } {
  let sets = 0
  let volume = 0
  let pbs = 0
  const done = new Set<string>()
  for (const ex of d.exercises) {
    let exPb = false
    for (const s of ex.sets) {
      const r = setResult(s)
      if (!r || s.wu) continue
      sets += 1
      volume += r.weight_kg * r.reps
      done.add(ex.exercise_slug)
      if (isPb(ex, s)) exPb = true
    }
    if (exPb) pbs += 1
  }
  return { sets, volume_kg: Math.round(volume), pbs, exercises: done.size }
}

/**
 * Which day of a rotation comes next: the day after the one in the most recent session of this program. Matched by
 * day id when given (so reordering days keeps the rotation right), else by position.
 */
export function nextDayIndex(
  dayCount: number,
  programId: string,
  recent: { program_id: string | null; day_position: number | null; program_day_id?: string | null }[],
  dayIds?: string[],
): number {
  if (dayIds) {
    const hit = recent.find((s) => s.program_id === programId && s.program_day_id != null && dayIds.includes(s.program_day_id))
    if (hit) return nextRotationIndex(dayCount, dayIds.indexOf(hit.program_day_id!))
  }
  const last = recent.find((s) => s.program_id === programId && s.day_position != null)
  return nextRotationIndex(dayCount, last?.day_position ?? null)
}

/** "3×8–12", or "3×8–12 + 1W" with warm-ups. */
export function schemeLabel(ex: DraftExercise): string {
  const w = ex.sets.filter((s) => s.wu).length
  return `${ex.sets.length - w}×${ex.rep_min}–${ex.rep_max}${w ? ` + ${w}W` : ''}`
}

/** What the same working set was last time ("50×12"), or "—". Warm-ups show "—". */
export function prevLabel(ex: DraftExercise, k: number): string {
  if (ex.sets[k]?.wu) return '—'
  const n = ex.sets.slice(0, k).filter((s) => !s.wu).length
  const p = ex.last[n]
  return p ? `${p.weight_kg === 0 ? 'BW' : fmt(p.weight_kg)}×${p.reps}` : '—'
}

/** Marks a set as warm-up or back to working. */
export const toggleWarmup = (ex: DraftExercise, k: number): DraftExercise => ({ ...ex, sets: ex.sets.map((s, j) => (j === k ? { ...s, wu: !s.wu } : s)) })

/** Removes a set (at least one stays). */
export const removeSet = (ex: DraftExercise, k: number): DraftExercise => (ex.sets.length <= 1 ? ex : { ...ex, sets: ex.sets.filter((_, j) => j !== k) })

/** A changed weight carries to the later working sets that still had the old weight and aren't done. */
export function cascadeWeight(ex: DraftExercise, k: number, from: string, to: string): DraftExercise {
  if (from === to || ex.sets[k]?.wu) return ex
  return { ...ex, sets: ex.sets.map((s, j) => (j > k && !s.wu && !s.done_at && s.weight === from ? { ...s, weight: to } : s)) }
}

/** For the session complete screen: new bests (best set's estimated 1RM) and a line of sets per exercise. */
export function recap(d: Draft): { prs: { slug: string; e1rm: number }[]; logged: { slug: string; line: string }[] } {
  const prs: { slug: string; e1rm: number }[] = []
  const logged: { slug: string; line: string }[] = []
  for (const ex of d.exercises) {
    const done = ex.sets.filter((s) => setResult(s))
    if (!done.length) continue
    logged.push({
      slug: ex.exercise_slug,
      line: done.map((s) => `${s.wu ? 'W ' : ''}${fmt(parseWeight(s.weight)!)}×${s.reps}${s.rpe != null ? ` @${s.rpe}` : ''}`).join(', '),
    })
    const best = Math.max(0, ...done.filter((s) => isPb(ex, s)).map((s) => { const r = setResult(s)!; return e1rm(r.weight_kg, r.reps, r.rpe) }))
    if (best > 0) prs.push({ slug: ex.exercise_slug, e1rm: best })
  }
  return { prs, logged }
}
