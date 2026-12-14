import { describe, expect, it } from 'vitest'
import { formatWeight, kgToLb, lbToKg, roundTo } from './units'

describe('units', () => {
  it('converts kg and lb both ways', () => {
    expect(kgToLb(100)).toBeCloseTo(220.46, 2)
    expect(lbToKg(kgToLb(72.5))).toBeCloseTo(72.5, 10)
  })

  it('rounds to a plate step', () => {
    expect(roundTo(73.6, 2.5)).toBe(72.5)
    expect(roundTo(73.8, 2.5)).toBe(75)
    expect(() => roundTo(10, 0)).toThrow()
  })

  it('formats weight in the preferred unit', () => {
    expect(formatWeight(78, 'metric')).toBe('78 kg')
    expect(formatWeight(78, 'imperial')).toBe('172 lb')
  })
})
