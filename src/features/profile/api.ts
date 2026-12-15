import type { SupabaseClient } from '@supabase/supabase-js'
import { addCustomExercise, customSlug, setCustomExercises, type CustomExerciseRow, type CustomMuscle } from '../../lib/exercises'
import { toProfileUpdate, type OnboardingInput, type Profile } from '../../lib/profile'
import { computeTargets, pickTargets, targetsChanged, type Targets } from '../../lib/targets'
import { loadActiveProgram, type ActiveProgram } from '../train/api'
import { loadRecentSessions, loadTraining, type RecentSession, type TrainingData } from '../train/workoutApi'

export type ProfileData = {
  profile: Profile | null
  latestWeightKg: number | null
  targets: Targets | null
  program: ActiveProgram | null
  /** Newest first. */
  recentSessions: RecentSession[]
  training: TrainingData
}

export async function loadProfile(client: SupabaseClient, userId: string): Promise<ProfileData> {
  const [p, w, t, program, recentSessions] = await Promise.all([
    client.from('profiles').select('*').eq('id', userId).maybeSingle(),
    client
      .from('body_measurements')
      .select('weight_kg')
      .not('weight_kg', 'is', null)
      .order('measured_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    client
      .from('targets')
      .select('calories, protein_g, carbs_g, fat_g, fibre_g, water_ml, sleep_h, sessions_per_week')
      .order('effective_from', { ascending: false })
      .limit(1)
      .maybeSingle(),
    loadActiveProgram(client),
    loadRecentSessions(client),
  ])
  for (const r of [p, w, t]) if (r.error) throw new Error(r.error.message)
  const weight = w.data?.weight_kg
  const targets = t.data ? (Object.fromEntries(Object.entries(t.data).map(([k, v]) => [k, Number(v)])) as Targets) : null
  const custom = await client.from('custom_exercises').select('id, name, muscle, bodyweight').order('created_at')
  // Own exercises are optional: if they can't load (e.g. before their migration runs), the app still works.
  setCustomExercises(custom.error ? [] : ((custom.data ?? []) as CustomExerciseRow[]))
  const slugs = [...new Set(program?.days.flatMap((d) => d.exercises.map((e) => e.exercise_slug)) ?? [])]
  const training = await loadTraining(client, slugs)
  return { profile: (p.data as Profile | null) ?? null, latestWeightKg: weight == null ? null : Number(weight), targets, program, recentSessions, training }
}

/**
 * Saves the onboarding answers. A new weight row is added only when the weight changed, so editing the profile
 * later does not create duplicate weigh-ins.
 */
export async function saveOnboarding(
  client: SupabaseClient,
  userId: string,
  input: OnboardingInput,
  previousWeightKg: number | null,
  previousTargets: Targets | null = null,
): Promise<void> {
  const { profile, weightKg } = toProfileUpdate(input)
  const up = await client.from('profiles').update(profile).eq('id', userId)
  if (up.error) throw new Error(up.error.message)
  if (previousWeightKg !== weightKg) {
    const ins = await client.from('body_measurements').insert({ user_id: userId, weight_kg: weightKg })
    if (ins.error) throw new Error(ins.error.message)
  }

  // Recalculate targets; store a new version only when something changed.
  const breakdown = computeTargets({
    sex: profile.sex,
    birthDate: profile.birth_date,
    heightCm: profile.height_cm,
    weightKg,
    activity: profile.activity_level,
    goal: profile.goal,
    trainingDaysPerWeek: profile.training_weekdays.length,
    sessionMinutes: profile.session_minutes,
  })
  const next = pickTargets(breakdown)
  if (targetsChanged(previousTargets, next)) {
    const tr = await client.from('targets').insert({ user_id: userId, ...next, source: 'auto', reason: breakdown.reason })
    if (tr.error) throw new Error(tr.error.message)
  }
}

/** A weigh-in from the Today screen. */
export async function logWeight(client: SupabaseClient, userId: string, kg: number): Promise<void> {
  const r = await client.from('body_measurements').insert({ user_id: userId, weight_kg: kg })
  if (r.error) throw new Error(r.error.message)
}

/** Saves the user's own exercise and returns its slug for routines and logs. */
export async function createExercise(client: SupabaseClient, userId: string, input: { name: string; muscle: CustomMuscle; bodyweight: boolean }): Promise<string> {
  const id = crypto.randomUUID()
  const row = { id, name: input.name.trim(), muscle: input.muscle, bodyweight: input.bodyweight }
  const r = await client.from('custom_exercises').insert({ ...row, user_id: userId })
  if (r.error) throw new Error(r.error.message)
  addCustomExercise(row)
  return customSlug(id)
}
