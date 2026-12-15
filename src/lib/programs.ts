// Builds a training program from the profile: split by training days, exercises by equipment, sets/reps/RPE by
// experience, trimmed to fit the session length. Pure and unit-tested.

import { exerciseBySlug, pickExercise, type Pattern } from './exercises'
import type { Experience } from './profile'

type Role = 'main' | 'secondary' | 'accessory'
type Slot = [Pattern, Role]
type DayTemplate = { key: string; name: string; slots: Slot[] }

const D = (key: string, name: string, slots: Slot[]): DayTemplate => ({ key, name, slots })

export const DAYS = {
  fbA: D('fb-a', 'Full Body A', [['squat', 'main'], ['horizontal_push', 'main'], ['horizontal_pull', 'secondary'], ['hinge', 'secondary'], ['lateral_raise', 'accessory'], ['biceps', 'accessory']]),
  fbB: D('fb-b', 'Full Body B', [['hinge', 'main'], ['vertical_push', 'main'], ['vertical_pull', 'secondary'], ['lunge', 'secondary'], ['rear_delt', 'accessory'], ['triceps', 'accessory']]),
  fbC: D('fb-c', 'Full Body C', [['incline_push', 'main'], ['horizontal_pull', 'main'], ['squat', 'secondary'], ['knee_flexion', 'accessory'], ['biceps', 'accessory'], ['core', 'accessory']]),
  upperA: D('upper-a', 'Upper A', [['horizontal_push', 'main'], ['horizontal_pull', 'main'], ['vertical_push', 'secondary'], ['vertical_pull', 'secondary'], ['lateral_raise', 'accessory'], ['triceps', 'accessory'], ['biceps', 'accessory']]),
  lowerA: D('lower-a', 'Lower A', [['squat', 'main'], ['hinge', 'secondary'], ['knee_flexion', 'accessory'], ['knee_extension', 'accessory'], ['calves', 'accessory'], ['core', 'accessory']]),
  upperB: D('upper-b', 'Upper B', [['incline_push', 'main'], ['vertical_pull', 'main'], ['horizontal_pull', 'secondary'], ['chest_fly', 'accessory'], ['rear_delt', 'accessory'], ['biceps', 'accessory'], ['triceps', 'accessory']]),
  lowerB: D('lower-b', 'Lower B', [['hinge', 'main'], ['lunge', 'secondary'], ['knee_flexion', 'accessory'], ['knee_extension', 'accessory'], ['calves', 'accessory'], ['core', 'accessory']]),
  push: D('push', 'Push', [['horizontal_push', 'main'], ['incline_push', 'secondary'], ['vertical_push', 'secondary'], ['lateral_raise', 'accessory'], ['chest_fly', 'accessory'], ['triceps', 'accessory']]),
  pull: D('pull', 'Pull', [['vertical_pull', 'main'], ['horizontal_pull', 'main'], ['rear_delt', 'accessory'], ['biceps', 'accessory'], ['core', 'accessory']]),
  legs: D('legs', 'Legs', [['squat', 'main'], ['hinge', 'secondary'], ['lunge', 'secondary'], ['knee_flexion', 'accessory'], ['knee_extension', 'accessory'], ['calves', 'accessory']]),
}

export const SPLITS: Record<number, { key: string; name: string; days: DayTemplate[] }> = {
  1: { key: 'full-body-1', name: 'Full Body, 1 day', days: [DAYS.fbA] },
  2: { key: 'full-body-2', name: 'Full Body, 2 days', days: [DAYS.fbA, DAYS.fbB] },
  3: { key: 'full-body-3', name: 'Full Body, 3 days', days: [DAYS.fbA, DAYS.fbB, DAYS.fbC] },
  4: { key: 'upper-lower-4', name: 'Upper / Lower, 4 days', days: [DAYS.upperA, DAYS.lowerA, DAYS.upperB, DAYS.lowerB] },
  5: { key: 'ul-ppl-5', name: 'Upper / Lower + Push / Pull / Legs, 5 days', days: [DAYS.upperA, DAYS.lowerA, DAYS.push, DAYS.pull, DAYS.legs] },
  6: { key: 'ppl-6', name: 'Push / Pull / Legs, 6 days', days: [DAYS.push, DAYS.pull, DAYS.legs, DAYS.push, DAYS.pull, DAYS.legs] },
}

export type Prescription = { sets: number; rep_min: number; rep_max: number; target_rpe: number; rest_s: number }

/** Sets, reps, effort (RPE 1-10) and rest by role and experience. Beginners stay further from failure. */
export function prescribe(role: Role, exp: Experience): Prescription {
  const rpeShift = exp === 'beginner' ? -0.5 : exp === 'advanced' ? 0.5 : 0
  if (role === 'main')
    return exp === 'beginner'
      ? { sets: 3, rep_min: 6, rep_max: 10, target_rpe: 7, rest_s: 150 }
      : { sets: exp === 'advanced' ? 4 : 3, rep_min: 5, rep_max: 8, target_rpe: 7.5 + rpeShift, rest_s: 180 }
  if (role === 'secondary') return { sets: 3, rep_min: 8, rep_max: 12, target_rpe: 8 + rpeShift, rest_s: 120 }
  return { sets: exp === 'beginner' ? 2 : 3, rep_min: 10, rep_max: 15, target_rpe: Math.min(9, 8.5 + rpeShift), rest_s: 75 }
}

/** Rough minutes for an exercise: each set about 40 s of work plus its rest, plus 3 min to warm up a main lift. */
export function estimateMinutes(p: Prescription, role: Role): number {
  return (p.sets * (40 + p.rest_s)) / 60 + (role === 'main' ? 3 : 0)
}

export type PlannedExercise = Prescription & { position: number; exercise_slug: string }
export type PlannedDay = { position: number; name: string; weekday: number | null; minutes: number; exercises: PlannedExercise[] }
/** weekly: each day has a fixed weekday. rotation: days are done in order on any training day. */
export type Schedule = 'weekly' | 'rotation'
export type PlannedProgram = { template_key: string; name: string; schedule: Schedule; days: PlannedDay[]; notes: string[] }

/** Monday first: 1..6 then 0 (Sunday). */
export const mondayFirst = (days: number[]) => [...new Set(days)].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))

export type ProgramInput = {
  trainingWeekdays: number[]
  equipment: string[]
  experience: Experience
  sessionMinutes: number
  /** Force a split size (e.g. full body 3x) instead of using the number of training days. */
  splitDays?: number
}

export function buildProgram(i: ProgramInput): PlannedProgram {
  const notes: string[] = []
  let weekdays = mondayFirst(i.trainingWeekdays)
  if (weekdays.length === 0) throw new Error('Pick at least one training day')
  if (weekdays.length === 7) {
    weekdays = weekdays.slice(0, 6)
    notes.push('Sunday is kept as a rest day: at least one full rest day a week helps recovery.')
  }
  const split = SPLITS[i.splitDays ?? weekdays.length]
  // If the forced split doesn't match the chosen days, run it as a rotation instead of fixed weekdays.
  const rotation = split.days.length !== weekdays.length

  const days: PlannedDay[] = split.days.map((tpl, di) => {
    const picked: { role: Role; ex: PlannedExercise; minutes: number }[] = []
    const used = new Set<string>()
    for (const [pattern, role] of tpl.slots) {
      const e = pickExercise(pattern, i.equipment)
      if (!e) {
        notes.push(`${tpl.name}: no ${pattern.replace('_', ' ')} exercise fits your equipment, so it was left out.`)
        continue
      }
      if (used.has(e.slug)) continue
      used.add(e.slug)
      const p = prescribe(role, i.experience)
      picked.push({ role, minutes: estimateMinutes(p, role), ex: { ...p, position: 0, exercise_slug: e.slug } })
    }
    // Trim accessories from the end until the day fits the session length (always keep at least 3 exercises).
    const total = () => picked.reduce((s, x) => s + x.minutes, 0)
    while (total() > i.sessionMinutes && picked.length > 3) {
      const idx = picked.map((x) => x.role).lastIndexOf('accessory')
      if (idx < 0) break
      picked.splice(idx, 1)
    }
    return {
      position: di,
      name: tpl.name,
      weekday: rotation ? null : weekdays[di],
      minutes: Math.round(total()),
      exercises: picked.map((x, pi) => ({ ...x.ex, position: pi })),
    }
  })

  const long = days.filter((d) => d.minutes > i.sessionMinutes + 5)
  if (long.length) notes.push(`Some days run longer than ${i.sessionMinutes} min. Shorten rests on accessories if you are short on time.`)
  if (rotation) notes.push(`The ${split.days.length} days are done in order on whichever days you train.`)
  return { template_key: split.key, name: split.name, schedule: rotation ? 'rotation' : 'weekly', days, notes: [...new Set(notes)] }
}

export function exerciseName(slug: string): string {
  return exerciseBySlug(slug)?.name ?? slug
}

// ---------------------------------------------------------------------------------------------------------------
// Fixed routines: a set list of exercises, done as a rotation. The first one is Noah's existing routine from his
// GymTracker export (his own training data, re-entered here; no GymTracker code is used).

type FixedEntry = [slug: string, sets: number, repMin: number, repMax: number]
type FixedRoutine = { key: string; name: string; days: { name: string; exercises: FixedEntry[] }[] }

const r3 = (slug: string, sets = 3): FixedEntry => [slug, sets, 8, 12]

export const FIXED_ROUTINES: FixedRoutine[] = [
  {
    key: 'ppl-shoulder-abs',
    name: 'Push / Pull / Shoulders & Abs / Legs',
    days: [
      { name: 'Push', exercises: [r3('incline-bench-press'), r3('machine-chest-press'), r3('pec-deck'), r3('machine-shoulder-press'), r3('machine-curl'), r3('jm-press'), r3('triceps-extension'), r3('dip')] },
      { name: 'Pull', exercises: [r3('pull-up'), r3('deadlift'), r3('machine-row'), r3('upper-back-row'), r3('lat-pulldown', 2), r3('preacher-curl'), r3('cable-curl'), r3('tricep-pushdown')] },
      { name: 'Shoulders & Abs', exercises: [r3('machine-lateral-raise'), r3('machine-shoulder-press'), r3('shrug'), r3('cable-pull'), r3('machine-curl'), r3('machine-dip'), r3('cable-crunch'), r3('rotary-torso'), r3('leg-raise')] },
      { name: 'Legs', exercises: [r3('hip-adduction'), r3('hip-abduction'), r3('bulgarian-split-squat'), r3('back-squat'), r3('hip-thrust'), r3('leg-extension'), r3('machine-calf-raise')] },
    ],
  },
]

/** Builds a fixed routine. Rep ranges and sets stay as written; effort targets and rests follow experience. */
export function buildFixed(key: string, exp: Experience): PlannedProgram {
  const r = FIXED_ROUTINES.find((x) => x.key === key)
  if (!r) throw new Error(`Unknown routine ${key}`)
  const shift = exp === 'beginner' ? -0.5 : exp === 'advanced' ? 0.5 : 0
  const days: PlannedDay[] = r.days.map((d, di) => {
    const exercises = d.exercises.map(([slug, sets, rep_min, rep_max], pi) => {
      const e = exerciseBySlug(slug)
      if (!e) throw new Error(`Unknown exercise ${slug}`)
      return { position: pi, exercise_slug: slug, sets, rep_min, rep_max, target_rpe: (e.compound ? 7.5 : 8) + shift, rest_s: e.compound ? 150 : 90 }
    })
    const minutes = Math.round(exercises.reduce((s, x) => s + estimateMinutes(x, 'secondary'), 0))
    return { position: di, name: d.name, weekday: null, minutes, exercises }
  })
  return {
    template_key: r.key,
    name: r.name,
    schedule: 'rotation',
    days,
    notes: [`The ${days.length} days are done in order on whichever days you train.`],
  }
}

export type ProgramOption = { key: string; label: string; description: string; build: (i: ProgramInput) => PlannedProgram }

/** Choices shown in the program picker, default first. */
export const PROGRAM_OPTIONS: ProgramOption[] = [
  {
    key: 'ppl-shoulder-abs',
    label: 'My current routine',
    description: 'Push, Pull, Shoulders & Abs, Legs in rotation, with your own exercises.',
    build: (i) => buildFixed('ppl-shoulder-abs', i.experience),
  },
  {
    key: 'full-body-3',
    label: 'Full body 3×',
    description: 'Every muscle about twice a week in three sessions.',
    build: (i) => buildProgram({ ...i, splitDays: 3 }),
  },
  {
    key: 'upper-lower-4',
    label: 'Upper / Lower 4×',
    description: 'Two upper and two lower days.',
    build: (i) => buildProgram({ ...i, splitDays: 4 }),
  },
  {
    key: 'auto',
    label: 'Built from my days',
    description: 'Split picked from how many days you chose, on those weekdays.',
    build: (i) => buildProgram(i),
  },
]
