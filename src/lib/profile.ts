// Profile types, option lists and validation. Pure: no Supabase, no React.

export type Sex = 'male' | 'female'
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
export type Goal = 'cut' | 'bulk' | 'recomp' | 'strength'
export type Experience = 'beginner' | 'intermediate' | 'advanced'

export type Profile = {
  id: string
  display_name: string | null
  time_zone: string
  unit_pref: 'metric' | 'imperial'
  birth_date: string | null
  sex: Sex | null
  height_cm: number | null
  activity_level: ActivityLevel | null
  goal: Goal | null
  goal_weight_kg: number | null
  experience: Experience | null
  training_weekdays: number[]
  session_minutes: number | null
  equipment: string[]
  diet_prefs: string[]
  allergies: string[]
  injuries: string | null
  onboarded_at: string | null
}

/** What the onboarding form collects. Weight is saved as a body measurement, not on the profile. */
export type OnboardingInput = {
  display_name: string
  birth_date: string
  sex: Sex | ''
  height_cm: string
  weight_kg: string
  activity_level: ActivityLevel | ''
  goal: Goal | ''
  goal_weight_kg: string
  experience: Experience | ''
  training_weekdays: number[]
  session_minutes: string
  equipment: string[]
  diet_prefs: string[]
  allergies: string
  injuries: string
}

export const ACTIVITY_OPTIONS: [ActivityLevel, string, string][] = [
  ['sedentary', 'Mostly sitting', 'Desk job or school, little walking'],
  ['light', 'Lightly active', 'Some walking every day'],
  ['moderate', 'Moderately active', 'On your feet a lot, or 8–10k steps'],
  ['active', 'Very active', 'Physical job or 12k+ steps'],
  ['very_active', 'Extremely active', 'Hard physical job plus sport'],
]

export const GOAL_OPTIONS: [Goal, string, string][] = [
  ['recomp', 'Lose fat and build muscle', 'Both at once ("recomp"): high protein, small or no calorie deficit'],
  ['cut', 'Lose fat fastest', 'Bigger calorie deficit, aim to keep the muscle you have'],
  ['bulk', 'Build muscle fastest', 'Small calorie surplus, expect a little fat gain'],
  ['strength', 'Get stronger', 'Maintenance calories, lifting numbers come first'],
]

export const EXPERIENCE_OPTIONS: [Experience, string, string][] = [
  ['beginner', 'Beginner', 'Under 1 year of regular training'],
  ['intermediate', 'Intermediate', '1–3 years'],
  ['advanced', 'Advanced', '3+ years'],
]

export const EQUIPMENT_OPTIONS = ['Barbell', 'Dumbbells', 'Machines', 'Cables', 'Pull-up bar', 'Bench', 'Bands', 'Kettlebells']
export const DIET_OPTIONS = ['Vegetarian', 'Vegan', 'Pescatarian', 'Halal', 'Lactose-free', 'Gluten-free']

/** Monday first, as people in Europe read a week. Values are JS weekday numbers (0 = Sunday). */
export const WEEKDAYS: [number, string][] = [
  [1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun'],
]

export function emptyOnboarding(p?: Partial<Profile> | null, latestWeightKg?: number | null): OnboardingInput {
  const s = (v: number | null | undefined) => (v == null ? '' : String(v))
  return {
    display_name: p?.display_name ?? '',
    birth_date: p?.birth_date ?? '',
    sex: p?.sex ?? '',
    height_cm: s(p?.height_cm),
    weight_kg: s(latestWeightKg),
    activity_level: p?.activity_level ?? '',
    goal: p?.goal ?? '',
    goal_weight_kg: s(p?.goal_weight_kg),
    experience: p?.experience ?? '',
    training_weekdays: p?.training_weekdays ?? [],
    session_minutes: s(p?.session_minutes ?? 60),
    equipment: p?.equipment ?? [],
    diet_prefs: p?.diet_prefs ?? [],
    allergies: (p?.allergies ?? []).join(', '),
    injuries: p?.injuries ?? '',
  }
}

/** Whole years between birth date and `today` (both YYYY-MM-DD or Date). */
export function ageOn(birthDate: string, today: Date = new Date()): number {
  const [y, m, d] = birthDate.split('-').map(Number)
  let age = today.getFullYear() - y
  const beforeBirthday = today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)
  if (beforeBirthday) age--
  return age
}

/** Accepts "72,5" as well as "72.5" (European keyboards). */
export function parseDecimal(value: string): number | null {
  const t = value.trim().replace(',', '.')
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

export type Errors = Partial<Record<keyof OnboardingInput, string>>

/** The form is split into pages; each page validates only its own fields. */
export const PAGES: (keyof OnboardingInput)[][] = [
  ['display_name', 'birth_date', 'sex', 'height_cm', 'weight_kg'],
  ['goal', 'goal_weight_kg', 'experience', 'activity_level'],
  ['training_weekdays', 'session_minutes', 'equipment'],
  ['diet_prefs', 'allergies', 'injuries'],
]

export function validate(input: OnboardingInput, today: Date = new Date()): Errors {
  const e: Errors = {}
  if (input.display_name.trim().length > 80) e.display_name = 'Keep it under 80 characters.'

  if (!input.birth_date) e.birth_date = 'Add your birth date.'
  else {
    const age = ageOn(input.birth_date, today)
    if (!Number.isFinite(age) || age < 13 || age > 110) e.birth_date = 'You need to be at least 13.'
  }
  if (!input.sex) e.sex = 'Pick one. It is only used for calorie maths.'

  const h = parseDecimal(input.height_cm)
  if (h == null || h < 100 || h > 250) e.height_cm = 'Height in cm, between 100 and 250.'
  const w = parseDecimal(input.weight_kg)
  if (w == null || w < 30 || w > 300) e.weight_kg = 'Weight in kg, between 30 and 300.'

  if (!input.goal) e.goal = 'Pick a goal.'
  if (input.goal_weight_kg.trim()) {
    const g = parseDecimal(input.goal_weight_kg)
    if (g == null || g < 30 || g > 300) e.goal_weight_kg = 'Goal weight in kg, between 30 and 300.'
    else if (w != null && input.goal === 'cut' && g > w) e.goal_weight_kg = 'For fat loss the goal should be below your weight.'
    else if (w != null && input.goal === 'bulk' && g < w) e.goal_weight_kg = 'For building muscle the goal should be above your weight.'
  }
  if (!input.experience) e.experience = 'Pick your experience.'
  if (!input.activity_level) e.activity_level = 'Pick how active your day is.'

  if (input.training_weekdays.length === 0) e.training_weekdays = 'Pick at least one day.'
  const mins = parseDecimal(input.session_minutes)
  if (mins == null || mins < 15 || mins > 240) e.session_minutes = 'Between 15 and 240 minutes.'
  if (input.equipment.length === 0) e.equipment = 'Pick at least one, or Bands if you train at home.'

  if (input.injuries.length > 500) e.injuries = 'Keep it under 500 characters.'
  return e
}

export function pageErrors(errors: Errors, page: number): Errors {
  return Object.fromEntries(Object.entries(errors).filter(([k]) => PAGES[page].includes(k as keyof OnboardingInput)))
}

/** Converts a valid form into the profile update and the starting weight. */
export function toProfileUpdate(input: OnboardingInput, now: Date = new Date()) {
  const list = (s: string) =>
    s
      .split(/[,;\n]/)
      .map((x) => x.trim())
      .filter(Boolean)
  return {
    profile: {
      display_name: input.display_name.trim() || null,
      birth_date: input.birth_date,
      sex: input.sex as Sex,
      height_cm: Math.round(parseDecimal(input.height_cm)! * 10) / 10,
      activity_level: input.activity_level as ActivityLevel,
      goal: input.goal as Goal,
      goal_weight_kg: input.goal_weight_kg.trim() ? Math.round(parseDecimal(input.goal_weight_kg)! * 10) / 10 : null,
      experience: input.experience as Experience,
      training_weekdays: [...input.training_weekdays].sort((a, b) => a - b),
      session_minutes: Math.round(parseDecimal(input.session_minutes)!),
      equipment: input.equipment,
      diet_prefs: input.diet_prefs,
      allergies: list(input.allergies),
      injuries: input.injuries.trim() || null,
      onboarded_at: now.toISOString(),
    },
    weightKg: Math.round(parseDecimal(input.weight_kg)! * 10) / 10,
  }
}
