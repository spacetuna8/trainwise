import { describe, expect, it } from 'vitest'
import { weighInDue, previewRows, addDays, agoLabel, dayKey, lastFourWeeks, mmss, setsPerMuscle, shortDate, weekStart, weekStreak } from './today'

describe('today', () => {
  it('uses the local day in the profile time zone', () => {
    expect(dayKey('2026-12-15T23:30:00Z', 'Europe/Zurich')).toBe('2026-12-16')
    expect(dayKey('2026-12-15T22:30:00Z', 'UTC')).toBe('2026-12-15')
  })

  it('starts weeks on Monday and labels days', () => {
    expect(weekStart('2026-12-15')).toBe('2026-12-14') // Tuesday → Monday
    expect(weekStart('2026-12-20')).toBe('2026-12-14') // Sunday → same week
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(shortDate('2026-12-15')).toBe('TUE 15.12')
    expect(mmss(150)).toBe('2:30')
  })

  it('says how long ago', () => {
    expect(agoLabel(null, '2026-12-15')).toBe('NEVER')
    expect(agoLabel('2026-12-15', '2026-12-15')).toBe('TODAY')
    expect(agoLabel('2026-12-14', '2026-12-15')).toBe('YESTERDAY')
    expect(agoLabel('2026-12-09', '2026-12-15')).toBe('6D AGO')
  })

  it('counts this week and the streak of weeks that hit the goal', () => {
    const days = ['2026-11-30', '2026-12-02', '2026-12-04', '2026-12-08', '2026-12-10', '2026-12-12', '2026-12-15']
    expect(weekStreak(days, 3, '2026-12-15')).toEqual({ thisWeek: 1, streak: 2 })
    expect(weekStreak([...days, '2026-12-16', '2026-12-17'], 3, '2026-12-17')).toEqual({ thisWeek: 3, streak: 3 })
    // A missed week breaks the streak.
    expect(weekStreak(['2026-11-30', '2026-12-01', '2026-12-02'], 3, '2026-12-15')).toEqual({ thisWeek: 0, streak: 0 })
  })

  it('lays out the last four weeks Monday first', () => {
    const cells = lastFourWeeks(['2026-12-12', '2026-11-23'], '2026-12-15')
    expect(cells).toHaveLength(28)
    expect(cells[0].day).toBe('2026-11-23')
    expect(cells[0].trained).toBe(true)
    expect(cells.find((c) => c.today)!.day).toBe('2026-12-15')
    expect(cells.at(-1)!).toMatchObject({ day: '2026-12-20', future: true })
  })

  it('counts working sets per primary muscle', () => {
    const rows = setsPerMuscle([
      { exercise_slug: 'back-squat', is_warmup: false },
      { exercise_slug: 'back-squat', is_warmup: true },
      { exercise_slug: 'lat-pulldown', is_warmup: false },
    ])
    expect(rows.find((r) => r.muscle === 'Quads')).toEqual({ muscle: 'Quads', sets: 1, target: 12 })
    expect(rows.find((r) => r.muscle === 'Back')!.sets).toBe(1)
    expect(rows.find((r) => r.muscle === 'Chest')!.sets).toBe(0)
  })

  it('previews the next weights, marking increases', () => {
    const h = (set_no: number, reps: number) => ({ session_id: 's1', exercise_slug: 'lat-pulldown', set_no, weight_kg: 50, reps, rpe: 8, is_warmup: false, logged_at: `2026-12-10T16:0${set_no}:00Z` })
    const ex = { sets: 3, rep_min: 8, rep_max: 12, target_rpe: 8, rest_s: 150 }
    const rows = previewRows([{ exercise_slug: 'lat-pulldown', ...ex }, { exercise_slug: 'back-squat', ...ex }], [h(1, 12), h(2, 12)])
    expect(rows[0]).toEqual({ slug: 'lat-pulldown', name: 'Lat Pulldown', scheme: '3×8–12', weight: '52.5', up: true, rest: '2:30' })
    expect(rows[1]).toMatchObject({ weight: '—', up: false })
  })

  it('asks for a weekly weigh-in from Sunday until one is logged', () => {
    expect(weighInDue(null, '2026-12-15')).toBe(true)
    expect(weighInDue('2026-12-13', '2026-12-15')).toBe(false) // weighed on Sunday
    expect(weighInDue('2026-12-12', '2026-12-15')).toBe(true) // last one before Sunday
    expect(weighInDue('2026-12-12', '2026-12-12')).toBe(false) // Saturday, already weighed after the previous Sunday
  })
})
