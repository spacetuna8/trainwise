import { describe, expect, it } from 'vitest'
import { recap, cascadeWeight, prevLabel, removeSet, schemeLabel, toggleWarmup, applyDeload, buildDraft, isPb, nextDayIndex, parseWeight, sessionsOf, summarize, toSetRows, type HistorySet, type PlannedDay } from './workout'

const day: PlannedDay = {
  id: 'd1',
  position: 0,
  name: 'Push',
  exercises: [
    { exercise_slug: 'bench-press', sets: 3, rep_min: 8, rep_max: 12, target_rpe: 8, rest_s: 150 },
    { exercise_slug: 'leg-press', sets: 2, rep_min: 8, rep_max: 12, target_rpe: 8, rest_s: 150 },
  ],
}

let n = 0
const set = (session: string, date: string, weight: number, reps: number, rpe: number | null = 8, slug = 'bench-press'): HistorySet => ({
  session_id: session,
  exercise_slug: slug,
  set_no: ++n,
  weight_kg: weight,
  reps,
  rpe,
  is_warmup: false,
  logged_at: `${date}T16:00:00Z`,
})
const now = new Date('2026-12-15T16:00:00Z')

describe('sessionsOf', () => {
  it('groups by session, oldest first, skipping warm-ups and other lifts', () => {
    const h = [set('b', '2026-12-10', 62.5, 8), set('a', '2026-12-01', 60, 12), { ...set('a', '2026-12-01', 20, 10), is_warmup: true }, set('c', '2026-12-12', 100, 10, 8, 'leg-press')]
    const s = sessionsOf(h, 'bench-press')
    expect(s.map((x) => x[0].session_id)).toEqual(['a', 'b'])
    expect(s[0]).toHaveLength(1)
  })
})

describe('buildDraft', () => {
  it('starts empty with no history, reps at the bottom of the range', () => {
    const d = buildDraft({ id: 'w1', programId: 'p1', day, history: [], now })
    expect(d.exercises).toHaveLength(2)
    expect(d.exercises[0].sets).toHaveLength(3)
    expect(d.exercises[0].sets[0]).toEqual({ weight: '', reps: '8', rpe: null, done_at: null })
    expect(d.exercises[0].suggestion).toBeNull()
    expect(d.started_at).toBe(now.toISOString())
  })

  it('prefills the suggested weight from the last session', () => {
    const h = [set('a', '2026-12-10', 60, 12), set('a', '2026-12-10', 60, 12), set('a', '2026-12-10', 60, 12)]
    const d = buildDraft({ id: 'w1', programId: 'p1', day, history: h, now })
    expect(d.exercises[0].suggestion?.action).toBe('increase')
    expect(d.exercises[0].sets[0].weight).toBe('62.5')
    expect(d.exercises[0].last).toHaveLength(3)
    expect(d.exercises[0].best_e1rm).toBeGreaterThan(0)
  })

  it('offers a lighter week when the lift has stalled', () => {
    const h = [
      set('a', '2026-11-01', 60, 10),
      set('b', '2026-11-08', 62.5, 10),
      set('c', '2026-11-15', 62.5, 9),
      set('d', '2026-11-22', 62.5, 9),
      set('e', '2026-11-29', 62.5, 8),
    ]
    const d = buildDraft({ id: 'w1', programId: 'p1', day, history: h, now })
    expect(d.exercises[0].deload).toEqual({ weight_kg: 57.5, sets: 2 }) // 62.5 kg less ~10%, rounded to 2.5
    const light = applyDeload(d.exercises[0])
    expect(light.sets).toHaveLength(2)
    expect(light.sets[0].weight).toBe('57.5')
    expect(light.deload).toBeNull()
  })
})

describe('saving', () => {
  it('stores only done, valid sets, renumbered', () => {
    const d = buildDraft({ id: 'w1', programId: 'p1', day, history: [], now })
    const t = '2026-12-15T16:10:00Z'
    d.exercises[0].sets = [
      { weight: '60', reps: '10', rpe: 8, done_at: t },
      { weight: '', reps: '10', rpe: null, done_at: t }, // no weight: skipped
      { weight: '60,5', reps: '9', rpe: 9, done_at: t },
    ]
    const rows = toSetRows(d)
    expect(rows).toHaveLength(2)
    expect(rows.map((r) => r.set_no)).toEqual([1, 2])
    expect(rows[1].weight_kg).toBe(60.5)
    expect(summarize(d)).toMatchObject({ sets: 2, volume_kg: 1145, exercises: 1 })
  })

  it('parses weights with comma decimals and rejects nonsense', () => {
    expect(parseWeight('62,5')).toBe(62.5)
    expect(parseWeight('abc')).toBeNull()
    expect(parseWeight('')).toBeNull()
  })

  it('flags a personal best only against earlier history', () => {
    const h = [set('a', '2026-12-10', 60, 10)]
    const d = buildDraft({ id: 'w1', programId: 'p1', day, history: h, now })
    const ex = d.exercises[0]
    expect(isPb(ex, { weight: '62.5', reps: '10', rpe: 8, done_at: 'x' })).toBe(true)
    expect(isPb(ex, { weight: '60', reps: '8', rpe: 8, done_at: 'x' })).toBe(false)
    const fresh = buildDraft({ id: 'w2', programId: 'p1', day, history: [], now }).exercises[0]
    expect(isPb(fresh, { weight: '100', reps: '10', rpe: 8, done_at: 'x' })).toBe(false)
  })
})

describe('nextDayIndex', () => {
  it('continues the rotation after the last session in the same program', () => {
    expect(nextDayIndex(4, 'p1', [])).toBe(0)
    expect(nextDayIndex(4, 'p1', [{ program_id: 'p1', day_position: 1 }])).toBe(2)
    expect(nextDayIndex(4, 'p1', [{ program_id: 'p1', day_position: 3 }])).toBe(0)
    expect(nextDayIndex(4, 'p1', [{ program_id: 'old', day_position: 2 }])).toBe(0)
  })

  it('follows the day id, so reordering days keeps the rotation', () => {
    // Pull (d2) was done last and has since moved to the top: the day after it comes next.
    const recent = [{ program_id: 'p1', day_position: 1, program_day_id: 'd2' }]
    expect(nextDayIndex(3, 'p1', recent, ['d2', 'd1', 'd3'])).toBe(1)
    // A deleted day falls back to position.
    expect(nextDayIndex(3, 'p1', [{ program_id: 'p1', day_position: 0, program_day_id: 'gone' }], ['d1', 'd2', 'd3'])).toBe(1)
  })
})

describe('warm-ups and set helpers', () => {
  const base = {
    exercise_slug: 'bench-press', rep_min: 8, rep_max: 12, target_rpe: 8, rest_s: 120, position: 0, planned_sets: 2, suggestion: null,
    last: [{ weight_kg: 60, reps: 10, rpe: 8 }, { weight_kg: 60, reps: 9, rpe: 9 }], best_e1rm: 80, deload: null,
  }
  const set = (weight: string, extra = {}) => ({ weight, reps: '10', rpe: null, done_at: null, ...extra })

  it('labels warm-ups and keeps PREV on working sets', () => {
    const ex = toggleWarmup({ ...base, sets: [set('40'), set('60'), set('60')] }, 0)
    expect(schemeLabel(ex)).toBe('2×8–12 + 1W')
    expect([0, 1, 2].map((k) => prevLabel(ex, k))).toEqual(['—', '60×10', '60×9'])
  })

  it('saves warm-ups flagged, and leaves them out of the summary and bests', () => {
    const t = '2026-12-15T16:00:00Z'
    const ex = { ...base, sets: [set('40', { wu: true, done_at: t, reps: '15' }), set('100', { done_at: t })] }
    const d = { v: 1 as const, id: 'w', program_id: null, program_day_id: null, day_name: 'Push', day_position: 0, started_at: t, finished_at: null, exercises: [ex] }
    expect(toSetRows(d).map((r) => [r.set_no, r.is_warmup])).toEqual([[1, true], [2, false]])
    expect(summarize(d)).toMatchObject({ sets: 1, volume_kg: 1000 })
    expect(isPb(ex, ex.sets[0])).toBe(false)
    expect(recap(d)).toEqual({ prs: [{ slug: 'bench-press', e1rm: 133.3 }], logged: [{ slug: 'bench-press', line: 'W 40×15, 100×10' }] })
  })

  it('removes a set and carries a weight change forward', () => {
    const ex = { ...base, sets: [set('60'), set('60', { done_at: 'x' }), set('60'), set('50')] }
    expect(cascadeWeight(ex, 0, '60', '62.5').sets.map((s) => s.weight)).toEqual(['60', '60', '62.5', '50'])
    expect(removeSet(ex, 3).sets).toHaveLength(3)
    expect(removeSet({ ...base, sets: [set('60')] }, 0).sets).toHaveLength(1)
  })
})
