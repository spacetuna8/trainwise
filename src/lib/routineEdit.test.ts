import { afterEach, describe, expect, it } from 'vitest'
import { addCustomExercise, exerciseBySlug, setCustomExercises } from './exercises'
import { setsPerMuscle } from './today'
import { checkDay, clampRest, clampRpe, clampSets, move, newExercise, searchExercises } from './routineEdit'

describe('routine editing', () => {
  it('gives new exercises sensible defaults', () => {
    expect(newExercise('back-squat')).toEqual({ exercise_slug: 'back-squat', sets: 3, rep_min: 8, rep_max: 12, target_rpe: 7.5, rest_s: 150 })
    expect(newExercise('cable-curl')).toMatchObject({ target_rpe: 8, rest_s: 90 })
  })

  it('searches the library and skips what is already in the routine', () => {
    const hits = searchExercises('curl', ['cable-curl'])
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.every((e) => e.name.toLowerCase().includes('curl'))).toBe(true)
    expect(hits.some((e) => e.slug === 'cable-curl')).toBe(false)
  })

  it('keeps numbers within the database limits', () => {
    expect([clampSets(0), clampSets(11), clampRest(-15), clampRest(615), clampRpe(10.5), clampRpe(7.3)]).toEqual([1, 10, 0, 600, 10, 7.5])
    expect(move(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c'])
    expect(move(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b'])
  })

  it('explains what stops a routine from saving', () => {
    const ex = newExercise('back-squat')
    expect(checkDay({ id: null, name: ' ', exercises: [ex] })).toMatch(/name/)
    expect(checkDay({ id: null, name: 'Legs', exercises: [] })).toMatch(/at least one/)
    expect(checkDay({ id: null, name: 'Legs', exercises: [{ ...ex, rep_min: 12, rep_max: 8 }] })).toMatch(/Back Squat: reps/)
    expect(checkDay({ id: null, name: 'Legs', exercises: [ex] })).toBeNull()
  })

  describe('own exercises', () => {
    afterEach(() => setCustomExercises([]))
    it('are found by search and count for their muscle', () => {
      setCustomExercises([{ id: 'a1', name: 'Klimmzüge eng', muscle: 'Back', bodyweight: true }])
      addCustomExercise({ id: 'a2', name: 'Landmine Press', muscle: 'Shoulders', bodyweight: false })
      expect(searchExercises('klimm', []).map((e) => e.slug)).toEqual(['custom-a1'])
      expect(exerciseBySlug('custom-a1')).toMatchObject({ name: 'Klimmzüge eng', primary: ['Back'], needs: [], pattern: 'custom' })
      expect(exerciseBySlug('custom-a2')!.needs.length).toBeGreaterThan(0)
      expect(setsPerMuscle([{ exercise_slug: 'custom-a2', is_warmup: false }]).find((m) => m.muscle === 'Shoulders')!.sets).toBe(1)
    })
  })
})
