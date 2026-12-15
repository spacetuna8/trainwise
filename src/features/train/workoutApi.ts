import type { SupabaseClient } from '@supabase/supabase-js'
import { toSetRows, type Draft, type HistorySet } from '../../lib/workout'

export type RecentSession = {
  id: string
  program_id: string | null
  program_day_id: string | null
  day_name: string
  day_position: number | null
  started_at: string
  ended_at: string | null
}

const fail = (r: { error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message)
}

/** Most recent sessions, newest first. */
export async function loadRecentSessions(client: SupabaseClient, limit = 10): Promise<RecentSession[]> {
  const r = await client
    .from('workout_sessions')
    .select('id, program_id, program_day_id, day_name, day_position, started_at, ended_at')
    .order('started_at', { ascending: false })
    .limit(limit)
  fail(r)
  return (r.data ?? []) as RecentSession[]
}

/** Everything the Today and Routines screens show besides the program. */
export type TrainingData = {
  /** Start times of sessions in the last year, newest first (for the week goal, streak and calendar). */
  sessionStarts: string[]
  /** Working and warm-up sets of the last 7 days (for sets per muscle). */
  weekSets: { exercise_slug: string; is_warmup: boolean }[]
  /** Past sets of the program's exercises (for next weights). */
  history: HistorySet[]
  /** Last weigh-ins, oldest first. */
  weights: { weight_kg: number; measured_at: string }[]
}

export async function loadTraining(client: SupabaseClient, slugs: string[], now = new Date()): Promise<TrainingData> {
  const ago = (days: number) => new Date(now.getTime() - days * 86400000).toISOString()
  const [s, w, b, history] = await Promise.all([
    client.from('workout_sessions').select('started_at').gte('started_at', ago(400)).order('started_at', { ascending: false }).limit(500),
    client.from('set_logs').select('exercise_slug, is_warmup').gte('logged_at', ago(7)).limit(2000),
    client.from('body_measurements').select('weight_kg, measured_at').not('weight_kg', 'is', null).order('measured_at', { ascending: false }).limit(12),
    loadHistory(client, slugs),
  ])
  for (const r of [s, w, b]) fail(r)
  return {
    sessionStarts: ((s.data ?? []) as { started_at: string }[]).map((x) => x.started_at),
    weekSets: (w.data ?? []) as TrainingData['weekSets'],
    history,
    weights: ((b.data ?? []) as { weight_kg: unknown; measured_at: string }[]).map((x) => ({ weight_kg: Number(x.weight_kg), measured_at: x.measured_at })).reverse(),
  }
}

/** Past working sets for the given exercises, newest first (enough for suggestions and stall checks). */
export async function loadHistory(client: SupabaseClient, slugs: string[]): Promise<HistorySet[]> {
  if (slugs.length === 0) return []
  const r = await client
    .from('set_logs')
    .select('session_id, exercise_slug, set_no, weight_kg, reps, rpe, is_warmup, logged_at')
    .in('exercise_slug', slugs)
    .eq('is_warmup', false)
    .order('logged_at', { ascending: false })
    .limit(1000)
  fail(r)
  // numeric columns arrive as strings
  return ((r.data ?? []) as HistorySet[]).map((s) => ({ ...s, weight_kg: Number(s.weight_kg), rpe: s.rpe == null ? null : Number(s.rpe) }))
}

/**
 * Saves a finished workout. Ids come from the phone and duplicates are ignored, so retrying after a dropped
 * connection is safe: nothing is stored twice.
 */
export async function saveWorkout(client: SupabaseClient, userId: string, d: Draft): Promise<void> {
  fail(
    await client.from('workout_sessions').upsert(
      {
        id: d.id,
        user_id: userId,
        program_id: d.program_id,
        program_day_id: d.program_day_id,
        day_name: d.day_name,
        day_position: d.day_position,
        started_at: d.started_at,
        ended_at: d.finished_at,
      },
      { onConflict: 'id', ignoreDuplicates: true },
    ),
  )
  const rows = toSetRows(d).map((r) => ({ ...r, user_id: userId, session_id: d.id }))
  if (rows.length) fail(await client.from('set_logs').upsert(rows, { onConflict: 'session_id,exercise_slug,set_no', ignoreDuplicates: true }))
}
