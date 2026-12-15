// Daily calorie and macro targets from the profile. Pure and unit-tested.
//
// Sources (see the PR for links):
// - BMR: Mifflin-St Jeor 1990, doi:10.1093/ajcn/51.2.241
// - Protein: gains in fat-free mass plateau around 1.6 g/kg/day (95% CI up to ~2.2), Morton et al. 2018,
//   doi:10.1136/bjsports-2017-097608. We use more when cutting to protect muscle.
// - Fat loss rate of about 0.5-1% of body weight per week to keep muscle, Helms et al. 2014, doi:10.1186/1550-2783-11-20
// - Recomp (lose fat and build muscle at once) works in trained people with progressive training, high protein and
//   at most a small deficit, Barakat et al. 2020, doi:10.1519/SSC.0000000000000584. So recomp eats at maintenance,
//   or a small deficit (10%, at most ~0.5% body weight/week) when the goal weight is below the current weight.
//
// These are starting estimates. From phase 2 the weekly review adjusts calories from the real weight trend.

import { ageOn, type ActivityLevel, type Goal, type Sex } from './profile'

export type TargetInput = {
  sex: Sex
  birthDate: string
  heightCm: number
  weightKg: number
  activity: ActivityLevel
  goal: Goal
  trainingDaysPerWeek: number
  sessionMinutes: number
  /** Optional goal weight. For recomp, a goal below the current weight adds a small deficit. */
  goalWeightKg?: number | null
}

export type Targets = {
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  fibre_g: number
  water_ml: number
  sleep_h: number
  sessions_per_week: number
}

export type TargetBreakdown = Targets & {
  age: number
  bmr: number
  dailyLifeKcal: number
  trainingKcal: number
  tdee: number
  adjustment: number
  floored: boolean
  reason: string
}

/** Multipliers on BMR for life outside the gym. Training is added separately below. */
export const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.35,
  moderate: 1.5,
  active: 1.65,
  very_active: 1.8,
}

/** Rough average energy cost of a resistance-training session, per minute including rests. */
export const TRAINING_KCAL_PER_MIN = 5
const KCAL_PER_KG_FAT = 7700

export const PROTEIN_G_PER_KG: Record<Goal, number> = { cut: 2.2, recomp: 2.0, bulk: 1.8, strength: 1.8 }
const FAT_SHARE = 0.27
const MIN_FAT_G_PER_KG = 0.6
export const CALORIE_FLOOR: Record<Sex, number> = { male: 1500, female: 1200 }

export function mifflinStJeor(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161)
}

const round = (n: number, step = 1) => Math.round(n / step) * step

export function computeTargets(i: TargetInput, today: Date = new Date()): TargetBreakdown {
  const age = ageOn(i.birthDate, today)
  const bmr = mifflinStJeor(i.sex, i.weightKg, i.heightCm, age)
  const dailyLifeKcal = bmr * ACTIVITY_FACTOR[i.activity]
  const trainingKcal = (i.trainingDaysPerWeek * i.sessionMinutes * TRAINING_KCAL_PER_MIN) / 7
  const tdee = dailyLifeKcal + trainingKcal

  // Under 18 we keep any deficit gentle, because growth still needs energy.
  const minor = age < 18
  let adjustment = 0
  let reason: string
  if (i.goal === 'cut') {
    const capPct = minor ? 0.1 : 0.2
    const maxForRate = (0.0075 * i.weightKg * KCAL_PER_KG_FAT) / 7 // about 0.75% of body weight per week
    adjustment = -Math.min(tdee * capPct, maxForRate)
    reason = `Fat loss: about ${round(-adjustment, 10)} kcal below maintenance${minor ? ' (kept gentle under 18)' : ''}.`
  } else if (i.goal === 'bulk') {
    adjustment = Math.min(tdee * 0.1, 300)
    reason = `Building muscle: about ${round(adjustment, 10)} kcal above maintenance for slow, mostly lean gain.`
  } else if (i.goal === 'recomp') {
    if (i.goalWeightKg != null && i.goalWeightKg < i.weightKg - 0.5) {
      const maxForRate = (0.005 * i.weightKg * KCAL_PER_KG_FAT) / 7 // about 0.5% of body weight per week
      adjustment = -Math.min(tdee * (minor ? 0.05 : 0.1), maxForRate)
      reason = `Lose fat and build muscle: a small deficit of about ${round(-adjustment, 10)} kcal, so you drift down towards ${i.goalWeightKg} kg slowly while high protein and progressive training build muscle.`
    } else {
      reason = 'Lose fat and build muscle: maintenance calories with high protein, so body weight stays about the same while body shape changes.'
    }
  } else {
    reason = 'Strength: maintenance calories so training performance comes first.'
  }

  let calories = tdee + adjustment
  const floor = CALORIE_FLOOR[i.sex]
  const floored = calories < floor
  if (floored) calories = floor
  calories = round(calories, 10)

  const protein_g = round(PROTEIN_G_PER_KG[i.goal] * i.weightKg)
  const fat_g = round(Math.max((calories * FAT_SHARE) / 9, MIN_FAT_G_PER_KG * i.weightKg))
  const carbs_g = Math.max(0, round((calories - protein_g * 4 - fat_g * 9) / 4))

  return {
    age,
    bmr: round(bmr),
    dailyLifeKcal: round(dailyLifeKcal),
    trainingKcal: round(trainingKcal),
    tdee: round(tdee, 10),
    adjustment: round(adjustment, 10),
    floored,
    reason: floored ? `${reason} Raised to the ${floor} kcal minimum.` : reason,
    calories,
    protein_g,
    carbs_g,
    fat_g,
    fibre_g: round((14 * calories) / 1000),
    water_ml: round(35 * i.weightKg, 50),
    sleep_h: age < 18 ? 9 : 8,
    sessions_per_week: i.trainingDaysPerWeek,
  }
}

/** True when two target sets differ enough to store a new version. */
export function targetsChanged(a: Targets | null, b: Targets): boolean {
  if (!a) return true
  return (Object.keys(b) as (keyof Targets)[]).some((k) => Number(a[k]) !== Number(b[k]))
}

export function pickTargets(t: TargetBreakdown): Targets {
  const { calories, protein_g, carbs_g, fat_g, fibre_g, water_ml, sleep_h, sessions_per_week } = t
  return { calories, protein_g, carbs_g, fat_g, fibre_g, water_ml, sleep_h, sessions_per_week }
}
