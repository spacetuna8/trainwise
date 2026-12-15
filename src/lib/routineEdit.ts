// Editing one routine (a program day): defaults for a new exercise, library search, and checks before saving.
// Pure and unit-tested. Limits match the database checks on program_days and program_exercises.

import { allExercises, exerciseBySlug, type Exercise } from './exercises'

export type EditExercise = { exercise_slug: string; sets: number; rep_min: number; rep_max: number; target_rpe: number; rest_s: number }
export type EditDay = { id: string | null; name: string; exercises: EditExercise[] }

export const LIMITS = { name: 60, exercises: 30, sets: [1, 10], reps: [1, 50], rpe: [5, 10], rest: [0, 600] } as const

/** A new exercise starts at 3 × 8–12. Compound lifts get a longer rest and a bit more room in reserve. */
export function newExercise(slug: string): EditExercise {
  const compound = exerciseBySlug(slug)?.compound ?? false
  return { exercise_slug: slug, sets: 3, rep_min: 8, rep_max: 12, target_rpe: compound ? 7.5 : 8, rest_s: compound ? 150 : 90 }
}

/** Library exercises whose name contains the query, not already in the routine, alphabetical. */
export function searchExercises(query: string, exclude: string[], max = 10): Exercise[] {
  const q = query.trim().toLowerCase()
  return allExercises().filter((e) => !exclude.includes(e.slug) && (!q || e.name.toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, max)
}

const clamp = (n: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, n))
export const clampSets = (n: number) => clamp(n, LIMITS.sets)
export const clampRest = (n: number) => clamp(n, LIMITS.rest)
export const clampRpe = (n: number) => clamp(Math.round(n * 2) / 2, LIMITS.rpe)

/** Moves an item one place up (-1) or down (+1). */
export function move<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir
  if (j < 0 || j >= list.length) return list
  const out = [...list]
  ;[out[i], out[j]] = [out[j], out[i]]
  return out
}

/** The first problem that would stop saving, in plain words, or null when the routine is fine. */
export function checkDay(d: EditDay): string | null {
  const name = d.name.trim()
  if (!name) return 'Give the routine a name.'
  if (name.length > LIMITS.name) return `Keep the name under ${LIMITS.name} characters.`
  if (d.exercises.length === 0) return 'Add at least one exercise.'
  if (d.exercises.length > LIMITS.exercises) return `A routine can have up to ${LIMITS.exercises} exercises.`
  for (const e of d.exercises) {
    const n = exerciseBySlug(e.exercise_slug)?.name ?? e.exercise_slug
    const [lo, hi] = LIMITS.reps
    if (!Number.isInteger(e.rep_min) || !Number.isInteger(e.rep_max) || e.rep_min < lo || e.rep_max > hi || e.rep_min > e.rep_max)
      return `${n}: reps must be whole numbers from ${lo} to ${hi}, low to high.`
  }
  return null
}
