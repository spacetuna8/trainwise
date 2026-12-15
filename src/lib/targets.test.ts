import { describe, expect, it } from 'vitest'
import { computeTargets, mifflinStJeor, pickTargets, targetsChanged, type TargetInput } from './targets'

const today = new Date(2026, 11, 15)
const noah: TargetInput = {
  sex: 'male',
  birthDate: '2000-06-01', // 26
  heightCm: 180,
  weightKg: 78,
  activity: 'light',
  goal: 'cut',
  trainingDaysPerWeek: 4,
  sessionMinutes: 60,
}

describe('mifflinStJeor', () => {
  it('matches the published equation', () => {
    // 10*78 + 6.25*180 - 5*26 + 5 = 1780
    expect(mifflinStJeor('male', 78, 180, 26)).toBe(1780)
    // 10*60 + 6.25*165 - 5*30 - 161 = 1320.25
    expect(mifflinStJeor('female', 60, 165, 30)).toBeCloseTo(1320.25)
  })
})

describe('computeTargets', () => {
  it('builds a fat-loss target with the right pieces', () => {
    const t = computeTargets(noah, today)
    expect(t.age).toBe(26)
    expect(t.bmr).toBe(1780)
    expect(t.dailyLifeKcal).toBe(2403) // 1780 * 1.35
    expect(t.trainingKcal).toBe(171) // 4 * 60 * 5 / 7
    expect(t.tdee).toBe(2570)
    // deficit = min(20% of 2574 = 515, 0.75%/wk of 78 kg = 643) = 515
    expect(t.adjustment).toBe(-510)
    expect(t.calories).toBe(2060)
    expect(t.protein_g).toBe(172) // 2.2 g/kg
    expect(t.fat_g).toBe(62) // 27% of 2060 / 9
    expect(t.carbs_g).toBe(204)
    expect(t.protein_g * 4 + t.carbs_g * 4 + t.fat_g * 9).toBeCloseTo(t.calories, -1)
    expect(t.water_ml).toBe(2750)
    expect(t.sleep_h).toBe(8)
    expect(t.reason).toMatch(/Fat loss/)
  })

  it('caps the deficit by weekly loss rate for lighter people', () => {
    const t = computeTargets({ ...noah, weightKg: 50, heightCm: 165, activity: 'very_active', trainingDaysPerWeek: 6 }, today)
    // 0.75% of 50 kg per week = 412 kcal/day, smaller than 20% of TDEE
    expect(t.adjustment).toBe(-410)
  })

  it('keeps the deficit gentle and sleep higher under 18', () => {
    const t = computeTargets({ ...noah, birthDate: '2010-01-01' }, today)
    expect(t.age).toBe(16)
    expect(Math.abs(t.adjustment)).toBeLessThanOrEqual(t.tdee * 0.1 + 10)
    expect(t.sleep_h).toBe(9)
    expect(t.reason).toMatch(/under 18/)
  })

  it('adds a small surplus for building muscle, capped at 300 kcal', () => {
    const t = computeTargets({ ...noah, goal: 'bulk', activity: 'very_active', trainingDaysPerWeek: 6, sessionMinutes: 90 }, today)
    expect(t.adjustment).toBe(300)
    expect(t.protein_g).toBe(140) // 1.8 g/kg
  })

  it('uses maintenance for recomp without a lower goal weight, and for strength', () => {
    expect(computeTargets({ ...noah, goal: 'recomp' }, today).adjustment).toBe(0)
    expect(computeTargets({ ...noah, goal: 'recomp', goalWeightKg: noah.weightKg }, today).adjustment).toBe(0)
    expect(computeTargets({ ...noah, goal: 'strength' }, today).adjustment).toBe(0)
  })

  it('adds a small deficit for recomp when the goal weight is lower', () => {
    const t = computeTargets({ ...noah, goal: 'recomp', goalWeightKg: 75 }, today)
    const cut = computeTargets({ ...noah, goal: 'cut' }, today)
    expect(t.adjustment).toBeLessThan(0)
    expect(t.adjustment).toBeGreaterThan(cut.adjustment) // gentler than a cut
    expect(-t.adjustment).toBeLessThanOrEqual(Math.round((0.005 * noah.weightKg * 7700) / 7 / 10) * 10) // ≤ ~0.5% BW/week
    expect(-t.adjustment).toBeLessThanOrEqual(Math.round(t.tdee * 0.1 / 10) * 10 + 10)
    expect(t.reason).toMatch(/towards 75 kg/)
  })

  it('never goes below the calorie floor', () => {
    const t = computeTargets(
      { ...noah, sex: 'female', weightKg: 42, heightCm: 150, birthDate: '1950-01-01', activity: 'sedentary', trainingDaysPerWeek: 1, sessionMinutes: 20 },
      today,
    )
    expect(t.calories).toBe(1200)
    expect(t.floored).toBe(true)
    expect(t.reason).toMatch(/1200 kcal minimum/)
  })

  it('keeps fat at a healthy minimum per kg', () => {
    const t = computeTargets({ ...noah, sex: 'female', weightKg: 100, heightCm: 150, birthDate: '1950-01-01', activity: 'sedentary', trainingDaysPerWeek: 1, sessionMinutes: 20 }, today)
    expect(t.fat_g).toBeGreaterThanOrEqual(60)
    expect(t.carbs_g).toBeGreaterThanOrEqual(0)
  })
})

describe('targetsChanged', () => {
  it('detects real changes only', () => {
    const t = pickTargets(computeTargets(noah, today))
    expect(targetsChanged(null, t)).toBe(true)
    expect(targetsChanged({ ...t }, t)).toBe(false)
    expect(targetsChanged({ ...t, calories: t.calories + 10 }, t)).toBe(true)
  })
})
