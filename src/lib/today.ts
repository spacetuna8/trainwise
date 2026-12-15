// Numbers for the Today screen: week goal and streak, last-4-weeks calendar, weekly sets per muscle, "last done".
// Pure and unit-tested. Days are local calendar days ('YYYY-MM-DD') in the profile time zone; weeks run Monday to Sunday.

import { exerciseBySlug, type Muscle } from './exercises'
import { suggestNext } from './progression'
import { sessionsOf, type HistorySet } from './workout'

export type DayKey = string

/** The local calendar day of a UTC timestamp in a time zone. */
export function dayKey(iso: string | Date, timeZone: string): DayKey {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
}

const toUtc = (k: DayKey) => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10))
const fromUtc = (t: number): DayKey => new Date(t).toISOString().slice(0, 10)
export const addDays = (k: DayKey, n: number): DayKey => fromUtc(toUtc(k) + n * 86400000)
export const daysBetween = (a: DayKey, b: DayKey) => Math.round((toUtc(b) - toUtc(a)) / 86400000)
/** 0 = Monday ... 6 = Sunday. */
export const mondayIndex = (k: DayKey) => (new Date(toUtc(k)).getUTCDay() + 6) % 7
export const weekStart = (k: DayKey): DayKey => addDays(k, -mondayIndex(k))

/** "TODAY", "YESTERDAY", "6D AGO" or "NEVER". */
export function agoLabel(last: DayKey | null, today: DayKey): string {
  if (!last) return 'NEVER'
  const n = daysBetween(last, today)
  return n <= 0 ? 'TODAY' : n === 1 ? 'YESTERDAY' : `${n}D AGO`
}

/** Sessions this week, and the run of full weeks (this one counts once it reaches the goal). */
export function weekStreak(trainingDays: DayKey[], goal: number, today: DayKey): { thisWeek: number; streak: number } {
  const perWeek = new Map<DayKey, number>()
  for (const d of trainingDays) perWeek.set(weekStart(d), (perWeek.get(weekStart(d)) ?? 0) + 1)
  const thisW = weekStart(today)
  const thisWeek = perWeek.get(thisW) ?? 0
  let streak = 0
  for (let w = addDays(thisW, -7); (perWeek.get(w) ?? 0) >= goal; w = addDays(w, -7)) streak += 1
  if (goal > 0 && thisWeek >= goal) streak += 1
  return { thisWeek, streak }
}

export type HeatCell = { day: DayKey; trained: boolean; today: boolean; future: boolean }

/** Four calendar weeks, Monday first, ending with the current week. */
export function lastFourWeeks(trainingDays: Iterable<DayKey>, today: DayKey): HeatCell[] {
  const set = new Set(trainingDays)
  const start = addDays(weekStart(today), -21)
  return Array.from({ length: 28 }, (_, i) => {
    const day = addDays(start, i)
    return { day, trained: set.has(day), today: day === today, future: day > today }
  })
}

/** Weekly working-set targets per muscle (the ones GymTracker shows), within the 10+ sets/week range linked to more growth. */
export const MUSCLE_TARGETS: [Muscle, number][] = [
  ['Chest', 12],
  ['Back', 14],
  ['Shoulders', 12],
  ['Biceps', 10],
  ['Triceps', 10],
  ['Abs', 8],
  ['Quads', 12],
  ['Hamstrings', 10],
]

/** Working sets in the given logs, counted once for each primary muscle of the exercise. */
export function setsPerMuscle(sets: { exercise_slug: string; is_warmup: boolean }[]): { muscle: Muscle; sets: number; target: number }[] {
  const n = new Map<Muscle, number>()
  for (const s of sets) {
    if (s.is_warmup) continue
    for (const m of exerciseBySlug(s.exercise_slug)?.primary ?? []) n.set(m, (n.get(m) ?? 0) + 1)
  }
  return MUSCLE_TARGETS.map(([muscle, target]) => ({ muscle, sets: n.get(muscle) ?? 0, target }))
}

/** "TUE 15.12" */
export function shortDate(k: DayKey): string {
  const dow = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'][mondayIndex(k)]
  return `${dow} ${k.slice(8, 10)}.${k.slice(5, 7)}`
}

/** "3:00", "1:30" */
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export type PreviewRow = { slug: string; name: string; scheme: string; weight: string; up: boolean; rest: string }

/** A day's exercises as shown on Today and Routines: sets × reps, next weight (up = heavier than last time) and rest. */
export function previewRows(
  exercises: { exercise_slug: string; sets: number; rep_min: number; rep_max: number; target_rpe: number; rest_s: number }[],
  history: HistorySet[],
): PreviewRow[] {
  return exercises.map((e) => {
    const lib = exerciseBySlug(e.exercise_slug)
    const last = (sessionsOf(history, e.exercise_slug).at(-1) ?? []).map(({ weight_kg, reps, rpe }) => ({ weight_kg, reps, rpe }))
    const s = suggestNext({ last, rep_min: e.rep_min, rep_max: e.rep_max, target_rpe: e.target_rpe, lower: lib?.lower ?? false })
    const weight = !s ? '—' : s.weight_kg === 0 ? 'BW' : String(Math.round(s.weight_kg * 100) / 100)
    return { slug: e.exercise_slug, name: lib?.name ?? e.exercise_slug, scheme: `${e.sets}×${e.rep_min}–${e.rep_max}`, weight, up: s?.action === 'increase', rest: mmss(e.rest_s) }
  })
}

/** Weekly weigh-in reminder: due when there is no weigh-in since the last reminder day (0 = Sunday, the default). */
export function weighInDue(lastWeighIn: DayKey | null, today: DayKey, weekday = 0): boolean {
  const back = (new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10))).getUTCDay() - weekday + 7) % 7
  const occurrence = addDays(today, -back)
  return !lastWeighIn || lastWeighIn < occurrence
}
