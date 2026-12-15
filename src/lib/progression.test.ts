import { describe, expect, it } from 'vitest'
import { deload, e1rm, isStalled, nextRotationIndex, suggestNext } from './progression'

describe('e1rm', () => {
  it('uses Epley and adds reps in reserve from RPE', () => {
    expect(e1rm(100, 10)).toBeCloseTo(133.3, 1)
    expect(e1rm(100, 8, 8)).toBeCloseTo(133.3, 1) // 8 reps + 2 in reserve = 10
    expect(e1rm(100, 1, 10)).toBe(100)
    expect(e1rm(100, 20)).toBe(150) // capped at 15 effective reps
    expect(e1rm(0, 5)).toBe(0)
  })
})

describe('suggestNext', () => {
  const base = { rep_min: 8, rep_max: 12, target_rpe: 8, lower: false }

  it('returns nothing without history', () => {
    expect(suggestNext({ ...base, last: [] })).toBeNull()
  })

  it('adds weight when every set hits the top of the range at target effort', () => {
    const s = suggestNext({ ...base, last: [{ weight_kg: 60, reps: 12, rpe: 8 }, { weight_kg: 60, reps: 12, rpe: 8.5 }] })
    expect(s).toMatchObject({ action: 'increase', weight_kg: 62.5, reps: 8 })
  })

  it('takes bigger jumps on lower-body lifts', () => {
    const s = suggestNext({ ...base, lower: true, last: [{ weight_kg: 100, reps: 12, rpe: 8 }] })
    expect(s).toMatchObject({ action: 'increase', weight_kg: 105 })
  })

  it('always adds at least one step on light weights', () => {
    expect(suggestNext({ ...base, last: [{ weight_kg: 10, reps: 12, rpe: null }] })?.weight_kg).toBe(12.5)
  })

  it('does not add weight if the top reps came at too high an effort', () => {
    const s = suggestNext({ ...base, last: [{ weight_kg: 60, reps: 12, rpe: 9.5 }, { weight_kg: 60, reps: 12, rpe: 9.5 }] })
    expect(s?.action).toBe('hold')
    expect(s?.weight_kg).toBe(60)
  })

  it('repeats the weight and asks for one more rep in the middle of the range', () => {
    const s = suggestNext({ ...base, last: [{ weight_kg: 60, reps: 10, rpe: 8 }, { weight_kg: 60, reps: 9, rpe: 8 }] })
    expect(s).toMatchObject({ action: 'repeat', weight_kg: 60, reps: 10 })
  })

  it('holds when a set fell below the range', () => {
    const s = suggestNext({ ...base, last: [{ weight_kg: 60, reps: 9, rpe: 8.5 }, { weight_kg: 60, reps: 7, rpe: 9 }] })
    expect(s).toMatchObject({ action: 'hold', weight_kg: 60, reps: 8 })
  })

  it('drops 5% when every set fell short at near-max effort', () => {
    const s = suggestNext({ ...base, last: [{ weight_kg: 80, reps: 6, rpe: 10 }, { weight_kg: 80, reps: 5, rpe: 9.5 }] })
    expect(s).toMatchObject({ action: 'reduce', weight_kg: 75 })
  })

  it('judges the heaviest sets and ignores lighter back-off sets', () => {
    const s = suggestNext({ ...base, last: [{ weight_kg: 60, reps: 12, rpe: 8 }, { weight_kg: 50, reps: 9, rpe: 7 }] })
    expect(s?.action).toBe('increase')
  })
})

describe('isStalled and deload', () => {
  it('needs 3 sessions without a new best', () => {
    expect(isStalled([100, 101, 102, 103])).toBe(false)
    expect(isStalled([100, 104, 103, 104, 102])).toBe(true)
    expect(isStalled([100, 99, 98])).toBe(false) // not enough history
  })

  it('deloads about 10% with one set fewer', () => {
    expect(deload(100, 3)).toEqual({ weight_kg: 90, sets: 2 })
    expect(deload(5, 1)).toEqual({ weight_kg: 5, sets: 1 })
  })
})

describe('nextRotationIndex', () => {
  it('moves to the next day and wraps', () => {
    expect(nextRotationIndex(4, null)).toBe(0)
    expect(nextRotationIndex(4, 0)).toBe(1)
    expect(nextRotationIndex(4, 3)).toBe(0)
  })
})

describe('body-weight exercises', () => {
  it('progresses reps, never adds weight, and never flags a stall', () => {
    const s = suggestNext({ last: [{ weight_kg: 0, reps: 12, rpe: 8 }, { weight_kg: 0, reps: 12, rpe: 8 }], rep_min: 8, rep_max: 12, target_rpe: 8, lower: false })
    expect(s).toMatchObject({ weight_kg: 0, action: 'repeat' })
    expect(suggestNext({ last: [{ weight_kg: 0, reps: 9, rpe: 9 }], rep_min: 8, rep_max: 12, target_rpe: 8, lower: false })).toMatchObject({ weight_kg: 0, reps: 10 })
    expect(isStalled([0, 0, 0, 0, 0])).toBe(false)
  })
})
