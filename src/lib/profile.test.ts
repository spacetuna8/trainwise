import { describe, expect, it } from 'vitest'
import { ageOn, emptyOnboarding, pageErrors, parseDecimal, toProfileUpdate, validate, type OnboardingInput } from './profile'

const today = new Date(2026, 11, 15) // 15 Dec 2026, local time

const good: OnboardingInput = {
  ...emptyOnboarding(),
  display_name: ' Noah ',
  birth_date: '2008-03-20',
  sex: 'male',
  height_cm: '180',
  weight_kg: '78,2',
  goal: 'cut',
  goal_weight_kg: '75',
  experience: 'intermediate',
  activity_level: 'light',
  training_weekdays: [6, 2, 4],
  session_minutes: '75',
  equipment: ['Barbell', 'Machines'],
  allergies: 'peanuts, shellfish;  ',
  injuries: '  ',
}

describe('ageOn', () => {
  it('counts whole years and respects the birthday', () => {
    expect(ageOn('2008-03-20', today)).toBe(18)
    expect(ageOn('2008-12-15', today)).toBe(18)
    expect(ageOn('2008-12-16', today)).toBe(17)
  })
})

describe('parseDecimal', () => {
  it('accepts commas and dots, rejects junk', () => {
    expect(parseDecimal('72,5')).toBe(72.5)
    expect(parseDecimal(' 72.5 ')).toBe(72.5)
    expect(parseDecimal('')).toBeNull()
    expect(parseDecimal('abc')).toBeNull()
  })
})

describe('validate', () => {
  it('passes a complete profile', () => {
    expect(validate(good, today)).toEqual({})
  })

  it('flags missing and out-of-range fields', () => {
    const e = validate({ ...emptyOnboarding(), session_minutes: '5' }, today)
    expect(Object.keys(e).sort()).toEqual(
      ['activity_level', 'birth_date', 'equipment', 'experience', 'goal', 'height_cm', 'session_minutes', 'sex', 'training_weekdays', 'weight_kg'].sort(),
    )
  })

  it('rejects under-13s', () => {
    expect(validate({ ...good, birth_date: '2015-01-01' }, today).birth_date).toMatch(/13/)
  })

  it('checks the goal weight direction against the goal', () => {
    expect(validate({ ...good, goal_weight_kg: '80' }, today).goal_weight_kg).toMatch(/below/)
    expect(validate({ ...good, goal: 'bulk', goal_weight_kg: '75' }, today).goal_weight_kg).toMatch(/above/)
    expect(validate({ ...good, goal: 'recomp', goal_weight_kg: '80' }, today).goal_weight_kg).toBeUndefined()
    expect(validate({ ...good, goal_weight_kg: '' }, today).goal_weight_kg).toBeUndefined()
  })

  it('splits errors by page', () => {
    const e = validate(emptyOnboarding(), today)
    expect(Object.keys(pageErrors(e, 0)).sort()).toEqual(['birth_date', 'height_cm', 'sex', 'weight_kg'])
    expect(pageErrors(e, 3)).toEqual({})
  })
})

describe('toProfileUpdate', () => {
  it('builds a clean profile row and the starting weight', () => {
    const now = new Date('2026-12-15T06:00:00Z')
    const { profile, weightKg } = toProfileUpdate(good, now)
    expect(weightKg).toBe(78.2)
    expect(profile).toMatchObject({
      display_name: 'Noah',
      height_cm: 180,
      goal_weight_kg: 75,
      training_weekdays: [2, 4, 6],
      session_minutes: 75,
      allergies: ['peanuts', 'shellfish'],
      injuries: null,
      onboarded_at: '2026-12-15T06:00:00.000Z',
    })
  })

  it('round-trips a saved profile back into the form', () => {
    const { profile } = toProfileUpdate(good)
    const back = emptyOnboarding({ ...profile, id: 'u1' }, 78.2)
    expect(back.allergies).toBe('peanuts, shellfish')
    expect(back.weight_kg).toBe('78.2')
    expect(validate(back, today)).toEqual({})
  })
})
