import type { Profile } from '../../lib/profile'
import { computeTargets, type TargetBreakdown } from '../../lib/targets'

/** Recomputes the breakdown from the profile, for explaining where the stored targets come from. */
export function breakdownFor(p: Profile | null, weightKg: number | null, today: Date = new Date()): TargetBreakdown | null {
  if (!p?.sex || !p.birth_date || !p.height_cm || !weightKg || !p.activity_level || !p.goal || !p.session_minutes) return null
  return computeTargets(
    {
      sex: p.sex,
      birthDate: p.birth_date,
      heightCm: Number(p.height_cm),
      weightKg,
      activity: p.activity_level,
      goal: p.goal,
      trainingDaysPerWeek: p.training_weekdays.length,
      sessionMinutes: p.session_minutes,
      goalWeightKg: p.goal_weight_kg == null ? null : Number(p.goal_weight_kg),
    },
    today,
  )
}
