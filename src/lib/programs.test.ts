import { describe, expect, it } from 'vitest'
import { EXERCISES, PREFERENCE, exerciseBySlug, pickExercise } from './exercises'
import { buildFixed, buildProgram, FIXED_ROUTINES, mondayFirst, prescribe, PROGRAM_OPTIONS, SPLITS } from './programs'

const gym = ['Barbell', 'Dumbbells', 'Machines', 'Cables', 'Pull-up bar', 'Bench']

describe('exercise library', () => {
  it('has unique slugs and every preference points at a real exercise of that pattern', () => {
    expect(new Set(EXERCISES.map((e) => e.slug)).size).toBe(EXERCISES.length)
    for (const [pattern, slugs] of Object.entries(PREFERENCE))
      for (const s of slugs) expect(exerciseBySlug(s)?.pattern, s).toBe(pattern)
  })

  it('always has a body-weight or bands option for the main patterns', () => {
    for (const p of ['squat', 'hinge', 'horizontal_push', 'vertical_push', 'horizontal_pull', 'vertical_pull'] as const)
      expect(pickExercise(p, ['Bands']), p).not.toBeNull()
  })

  it('picks by equipment', () => {
    expect(pickExercise('squat', gym)?.slug).toBe('back-squat')
    expect(pickExercise('squat', ['Machines'])?.slug).toBe('hack-squat')
    expect(pickExercise('horizontal_push', ['Dumbbells'])?.slug).toBe('push-up') // DB bench needs a bench
    expect(pickExercise('vertical_pull', [])).toBeNull()
  })
})

describe('prescribe', () => {
  it('keeps beginners further from failure and gives advanced lifters more volume', () => {
    expect(prescribe('main', 'beginner')).toMatchObject({ target_rpe: 7, rep_min: 6, rep_max: 10 })
    expect(prescribe('main', 'intermediate')).toMatchObject({ sets: 3, target_rpe: 7.5 })
    expect(prescribe('main', 'advanced')).toMatchObject({ sets: 4, target_rpe: 8 })
    expect(prescribe('accessory', 'advanced').target_rpe).toBeLessThanOrEqual(9)
  })
})

describe('buildProgram', () => {
  it('orders weekdays Monday first', () => {
    expect(mondayFirst([0, 4, 2, 2])).toEqual([2, 4, 0])
  })

  it('picks the split from the number of training days', () => {
    for (const n of [1, 2, 3, 4, 5, 6]) {
      const days = [1, 2, 3, 4, 5, 6].slice(0, n)
      const p = buildProgram({ trainingWeekdays: days, equipment: gym, experience: 'intermediate', sessionMinutes: 90 })
      expect(p.template_key).toBe(SPLITS[n].key)
      expect(p.days.map((d) => d.weekday)).toEqual(days)
    }
  })

  it('keeps a rest day when all 7 days are picked', () => {
    const p = buildProgram({ trainingWeekdays: [0, 1, 2, 3, 4, 5, 6], equipment: gym, experience: 'advanced', sessionMinutes: 90 })
    expect(p.days).toHaveLength(6)
    expect(p.days.map((d) => d.weekday)).not.toContain(0)
    expect(p.notes.join(' ')).toMatch(/rest day/)
  })

  it('fits a schedule that skips Monday and Wednesday', () => {
    const p = buildProgram({ trainingWeekdays: [2, 4, 6, 0], equipment: gym, experience: 'intermediate', sessionMinutes: 75 })
    expect(p.name).toMatch(/Upper \/ Lower/)
    expect(p.days.map((d) => [d.weekday, d.name])).toEqual([[2, 'Upper A'], [4, 'Lower A'], [6, 'Upper B'], [0, 'Lower B']])
    expect(p.days[0].exercises[0]).toMatchObject({ exercise_slug: 'bench-press', sets: 3, rep_min: 5, rep_max: 8, target_rpe: 7.5 })
  })

  it('trims accessories to fit short sessions but keeps at least 3 exercises', () => {
    const long = buildProgram({ trainingWeekdays: [1, 3, 5], equipment: gym, experience: 'intermediate', sessionMinutes: 120 })
    const short = buildProgram({ trainingWeekdays: [1, 3, 5], equipment: gym, experience: 'intermediate', sessionMinutes: 30 })
    expect(short.days[0].exercises.length).toBeLessThan(long.days[0].exercises.length)
    for (const d of short.days) expect(d.exercises.length).toBeGreaterThanOrEqual(3)
    expect(short.notes.join(' ')).toMatch(/longer than 30 min/)
    for (const d of long.days) expect(d.minutes).toBeLessThanOrEqual(120)
  })

  it('works with bands only and notes what was left out', () => {
    const p = buildProgram({ trainingWeekdays: [1, 4], equipment: ['Bands'], experience: 'beginner', sessionMinutes: 45 })
    expect(p.days.every((d) => d.exercises.length >= 3)).toBe(true)
    const all = p.days.flatMap((d) => d.exercises.map((e) => exerciseBySlug(e.exercise_slug)!))
    expect(all.every((e) => e.needs.every((n) => n === 'Bands'))).toBe(true)
  })

  it('never repeats an exercise within a day and numbers positions in order', () => {
    const p = buildProgram({ trainingWeekdays: [1, 2, 3, 4, 5, 6], equipment: ['Dumbbells', 'Bench'], experience: 'intermediate', sessionMinutes: 90 })
    for (const d of p.days) {
      const slugs = d.exercises.map((e) => e.exercise_slug)
      expect(new Set(slugs).size).toBe(slugs.length)
      expect(d.exercises.map((e) => e.position)).toEqual(slugs.map((_, i) => i))
    }
  })

  it('runs a forced split as a rotation when it does not match the chosen days', () => {
    const p = buildProgram({ trainingWeekdays: [2, 4, 5, 6], equipment: gym, experience: 'intermediate', sessionMinutes: 75, splitDays: 3 })
    expect(p.template_key).toBe('full-body-3')
    expect(p.schedule).toBe('rotation')
    expect(p.days.every((d) => d.weekday === null)).toBe(true)
    const w = buildProgram({ trainingWeekdays: [2, 4, 6], equipment: gym, experience: 'intermediate', sessionMinutes: 75, splitDays: 3 })
    expect(w.schedule).toBe('weekly')
  })
})

describe('fixed routines', () => {
  it('only uses exercises that exist in the library', () => {
    for (const r of FIXED_ROUTINES) for (const d of r.days) for (const [slug] of d.exercises) expect(exerciseBySlug(slug), slug).toBeDefined()
  })

  it("keeps Noah's routine as written, as a 4-day rotation", () => {
    const p = buildFixed('ppl-shoulder-abs', 'intermediate')
    expect(p.schedule).toBe('rotation')
    expect(p.days.map((d) => d.name)).toEqual(['Push', 'Pull', 'Shoulders & Abs', 'Legs'])
    expect(p.days.map((d) => d.exercises.length)).toEqual([8, 8, 9, 7])
    expect(p.days[0].exercises[0]).toMatchObject({ exercise_slug: 'incline-bench-press', sets: 3, rep_min: 8, rep_max: 12, target_rpe: 7.5 })
    expect(p.days[1].exercises.find((e) => e.exercise_slug === 'lat-pulldown')?.sets).toBe(2)
    expect(p.days.every((d) => d.weekday === null)).toBe(true)
  })

  it('adjusts effort targets by experience', () => {
    expect(buildFixed('ppl-shoulder-abs', 'beginner').days[0].exercises[0].target_rpe).toBe(7)
    expect(buildFixed('ppl-shoulder-abs', 'advanced').days[0].exercises[2].target_rpe).toBe(8.5)
  })

  it('offers the current routine first in the picker', () => {
    expect(PROGRAM_OPTIONS[0].key).toBe('ppl-shoulder-abs')
    expect(PROGRAM_OPTIONS.map((o) => o.key)).toEqual(['ppl-shoulder-abs', 'full-body-3', 'upper-lower-4', 'auto'])
  })
})
