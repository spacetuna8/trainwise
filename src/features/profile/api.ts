import type { SupabaseClient } from '@supabase/supabase-js'
import { toProfileUpdate, type OnboardingInput, type Profile } from '../../lib/profile'

export type ProfileData = { profile: Profile | null; latestWeightKg: number | null }

export async function loadProfile(client: SupabaseClient, userId: string): Promise<ProfileData> {
  const [p, w] = await Promise.all([
    client.from('profiles').select('*').eq('id', userId).maybeSingle(),
    client
      .from('body_measurements')
      .select('weight_kg')
      .not('weight_kg', 'is', null)
      .order('measured_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])
  if (p.error) throw new Error(p.error.message)
  if (w.error) throw new Error(w.error.message)
  const weight = w.data?.weight_kg
  return { profile: (p.data as Profile | null) ?? null, latestWeightKg: weight == null ? null : Number(weight) }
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
): Promise<void> {
  const { profile, weightKg } = toProfileUpdate(input)
  const up = await client.from('profiles').update(profile).eq('id', userId)
  if (up.error) throw new Error(up.error.message)
  if (previousWeightKg !== weightKg) {
    const ins = await client.from('body_measurements').insert({ user_id: userId, weight_kg: weightKg })
    if (ins.error) throw new Error(ins.error.message)
  }
}
