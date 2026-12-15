// Load progression for the workout logger. Pure and unit-tested.
//
// Estimated 1RM: Epley (weight × (1 + reps/30)), with reps in reserve added when RPE is known:
// RIR = 10 − RPE, so 8 reps at RPE 8 counts like 10 reps to failure. Capped at 15 effective reps, where the
// formula stops being useful.
//
// Next-session suggestion (double progression with an effort check):
// - Every working set hit the top of the rep range at or below the target RPE (+0.5) → add weight:
//   +2.5% upper body, +5% lower body, at least one step (default 2.5 kg).
// - Effort ran more than 1 RPE above target, or any set fell below the rep range → keep the weight.
// - Every set fell below the rep range at RPE 9.5+ → drop 5%.
// - Otherwise → same weight, try for one more rep.
// Stall: no new best e1RM in the last 3 sessions of an exercise → suggest a lighter week (skippable).

export type SetResult = { weight_kg: number; reps: number; rpe: number | null }

export function e1rm(weightKg: number, reps: number, rpe: number | null = null): number {
  if (weightKg <= 0 || reps <= 0) return 0
  const rir = rpe == null ? 0 : Math.max(0, 10 - rpe)
  const effective = Math.min(15, reps + rir)
  if (effective <= 1) return weightKg
  return Math.round(weightKg * (1 + effective / 30) * 10) / 10
}

export const roundToStep = (kg: number, step: number) => Math.round(kg / step) * step

export type Suggestion = {
  weight_kg: number
  reps: number
  action: 'increase' | 'repeat' | 'hold' | 'reduce'
  reason: string
}

export type SuggestInput = {
  last: SetResult[]
  rep_min: number
  rep_max: number
  target_rpe: number
  lower: boolean
  step?: number
}

export function suggestNext(i: SuggestInput): Suggestion | null {
  const sets = i.last.filter((s) => s.reps > 0)
  if (sets.length === 0) return null
  const step = i.step ?? 2.5
  const top = Math.max(...sets.map((s) => s.weight_kg))
  const work = sets.filter((s) => s.weight_kg === top)
  const rpes = work.map((s) => s.rpe).filter((r): r is number => r != null)
  const avgRpe = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null
  const minReps = Math.min(...work.map((s) => s.reps))
  const allTop = work.every((s) => s.reps >= i.rep_max)
  const allBelow = work.every((s) => s.reps < i.rep_min)

  // Body weight only (0 kg): progress with reps, never by adding a token 2.5 kg.
  if (top === 0) {
    if (allTop) return { weight_kg: 0, reps: i.rep_max, action: 'repeat', reason: `All sets hit ${i.rep_max} reps: add reps, slow the tempo or pick a harder variation.` }
    const reps = Math.min(i.rep_max, minReps + 1)
    return { weight_kg: 0, reps, action: 'repeat', reason: `Body weight: aim for ${reps} reps.` }
  }

  if (allTop && (avgRpe == null || avgRpe <= i.target_rpe + 0.5)) {
    const pct = i.lower ? 0.05 : 0.025
    const next = Math.max(top + step, roundToStep(top * (1 + pct), step))
    return { weight_kg: next, reps: i.rep_min, action: 'increase', reason: `All sets hit ${i.rep_max} reps: go up to ${next} kg.` }
  }
  if (allBelow && avgRpe != null && avgRpe >= 9.5) {
    const next = Math.max(step, roundToStep(top * 0.95, step))
    return { weight_kg: next, reps: i.rep_min, action: 'reduce', reason: `Reps fell short at near-max effort: drop to ${next} kg.` }
  }
  if ((avgRpe != null && avgRpe > i.target_rpe + 1) || minReps < i.rep_min) {
    return { weight_kg: top, reps: Math.max(i.rep_min, minReps), action: 'hold', reason: `Hard last time: stay at ${top} kg and own the reps.` }
  }
  const reps = Math.min(i.rep_max, minReps + 1)
  return { weight_kg: top, reps, action: 'repeat', reason: `Same weight, aim for ${reps} reps.` }
}

/** Best e1RM per session (oldest first) → true when the last 3 sessions set no new best. */
export function isStalled(sessionBests: number[], window = 3): boolean {
  if (sessionBests.length < window + 1) return false
  if (sessionBests.some((b) => b <= 0)) return false // body-weight lifts: no load to compare
  const before = Math.max(...sessionBests.slice(0, -window))
  const recent = Math.max(...sessionBests.slice(-window))
  return recent <= before
}

/** A lighter week: about 10% less weight and one set fewer, same reps. */
export function deload(weightKg: number, sets: number, step = 2.5): { weight_kg: number; sets: number } {
  return { weight_kg: Math.max(step, roundToStep(weightKg * 0.9, step)), sets: Math.max(1, sets - 1) }
}

/** In a rotation, the day after the last one done (wrapping round), or the first day. */
export function nextRotationIndex(dayCount: number, lastDoneIndex: number | null): number {
  if (dayCount <= 0) return 0
  if (lastDoneIndex == null || lastDoneIndex < 0) return 0
  return (lastDoneIndex + 1) % dayCount
}
