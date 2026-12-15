import type { SupabaseClient } from '@supabase/supabase-js'
import type { PlannedProgram } from '../../lib/programs'
import type { EditDay } from '../../lib/routineEdit'
import type { PlannedDay } from '../../lib/workout'

export type ProgramExercise = {
  id: string
  position: number
  exercise_slug: string
  sets: number
  rep_min: number
  rep_max: number
  target_rpe: number
  rest_s: number
}
export type ProgramDay = { id: string; position: number; name: string; weekday: number | null; exercises: ProgramExercise[] }
export type ActiveProgram = { id: string; name: string; template_key: string; schedule: 'weekly' | 'rotation'; started_at: string; days: ProgramDay[] }

const fail = (r: { error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message)
}

export async function loadActiveProgram(client: SupabaseClient): Promise<ActiveProgram | null> {
  const p = await client.from('programs').select('id, name, template_key, schedule, started_at').eq('active', true).maybeSingle()
  fail(p)
  if (!p.data) return null
  const d = await client.from('program_days').select('id, position, name, weekday').eq('program_id', p.data.id).order('position')
  fail(d)
  const days = (d.data ?? []) as Omit<ProgramDay, 'exercises'>[]
  const ids = days.map((x) => x.id)
  const e = ids.length
    ? await client
        .from('program_exercises')
        .select('id, program_day_id, position, exercise_slug, sets, rep_min, rep_max, target_rpe, rest_s')
        .in('program_day_id', ids)
        .order('position')
    : { data: [], error: null }
  fail(e)
  const rows = (e.data ?? []) as (ProgramExercise & { program_day_id: string })[]
  return {
    ...(p.data as Omit<ActiveProgram, 'days'>),
    days: days
      .sort((a, b) => a.position - b.position)
      .map((day) => ({
        ...day,
        exercises: rows
          .filter((r) => r.program_day_id === day.id)
          .sort((a, b) => a.position - b.position)
          .map(({ program_day_id: _drop, ...r }) => ({ ...r, target_rpe: Number(r.target_rpe) })),
      })),
  }
}

/**
 * Saves a planned program and makes it the active one. The new program is written inactive first and switched on
 * last, so a failure halfway never leaves you without a working program.
 */
export async function startProgram(client: SupabaseClient, userId: string, plan: PlannedProgram): Promise<void> {
  const programId = crypto.randomUUID()
  fail(await client.from('programs').insert({ id: programId, user_id: userId, name: plan.name, template_key: plan.template_key, schedule: plan.schedule, active: false }))

  const days = plan.days.map((d) => ({ id: crypto.randomUUID(), user_id: userId, program_id: programId, position: d.position, name: d.name, weekday: d.weekday }))
  fail(await client.from('program_days').insert(days))

  const exercises = plan.days.flatMap((d, i) =>
    d.exercises.map((e) => ({
      user_id: userId,
      program_day_id: days[i].id,
      position: e.position,
      exercise_slug: e.exercise_slug,
      sets: e.sets,
      rep_min: e.rep_min,
      rep_max: e.rep_max,
      target_rpe: e.target_rpe,
      rest_s: e.rest_s,
    })),
  )
  if (exercises.length) fail(await client.from('program_exercises').insert(exercises))

  fail(await client.from('programs').update({ active: false }).eq('active', true))
  fail(await client.from('programs').update({ active: true }).eq('id', programId))
}

/** A saved program day in the shape the workout logger starts from. */
export function toPlannedDay(day: ProgramDay): PlannedDay {
  return {
    id: day.id,
    position: day.position,
    name: day.name,
    exercises: day.exercises.map(({ exercise_slug, sets, rep_min, rep_max, target_rpe, rest_s }) => ({ exercise_slug, sets, rep_min, rep_max, target_rpe, rest_s })),
  }
}

/**
 * Swaps a day with the one above it, so the rotation runs in the new order. Positions are unique per program, so
 * the first day is parked on a free position while the other moves.
 */
export async function moveDayUp(client: SupabaseClient, program: ActiveProgram, index: number): Promise<void> {
  const a = program.days[index]
  const b = program.days[index - 1]
  if (!a || !b) return
  const used = new Set(program.days.map((d) => d.position))
  const free = Array.from({ length: 14 }, (_, i) => i).find((p) => !used.has(p))
  if (free == null) throw new Error('Too many days to reorder')
  fail(await client.from('program_days').update({ position: free }).eq('id', a.id))
  fail(await client.from('program_days').update({ position: a.position }).eq('id', b.id))
  fail(await client.from('program_days').update({ position: b.position }).eq('id', a.id))
}

/**
 * Saves one routine: a new day goes at the end of the program; an existing day gets its name and exercise list
 * replaced. Exercises are stored by library slug, so past sets and suggestions stay linked.
 */
export async function saveDay(client: SupabaseClient, userId: string, program: ActiveProgram, day: EditDay): Promise<void> {
  let dayId = day.id
  if (dayId) {
    fail(await client.from('program_days').update({ name: day.name.trim() }).eq('id', dayId))
    fail(await client.from('program_exercises').delete().eq('program_day_id', dayId))
  } else {
    const position = Math.max(-1, ...program.days.map((d) => d.position)) + 1
    if (position > 13) throw new Error('A program can have up to 14 routines.')
    dayId = crypto.randomUUID()
    fail(await client.from('program_days').insert({ id: dayId, user_id: userId, program_id: program.id, position, name: day.name.trim(), weekday: null }))
  }
  const rows = day.exercises.map((e, position) => ({ user_id: userId, program_day_id: dayId, position, ...e }))
  if (rows.length) fail(await client.from('program_exercises').insert(rows))
}

/** Deletes a routine (its exercises go with it) and closes the gap in positions. Past workouts stay. */
export async function deleteDay(client: SupabaseClient, program: ActiveProgram, dayId: string): Promise<void> {
  fail(await client.from('program_days').delete().eq('id', dayId))
  const rest = program.days.filter((d) => d.id !== dayId).sort((a, b) => a.position - b.position)
  for (const [i, d] of rest.entries()) if (d.position !== i) fail(await client.from('program_days').update({ position: i }).eq('id', d.id))
}
