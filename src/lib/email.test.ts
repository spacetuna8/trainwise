import { describe, expect, it } from 'vitest'
import { isPlausibleEmail, normalizeCode } from './email'

describe('email helpers', () => {
  it('accepts normal addresses and rejects typos', () => {
    expect(isPlausibleEmail('noah@example.com')).toBe(true)
    expect(isPlausibleEmail('  noah@example.de ')).toBe(true)
    expect(isPlausibleEmail('noah@example')).toBe(false)
    expect(isPlausibleEmail('noah example.com')).toBe(false)
  })

  it('keeps only digits in a code', () => {
    expect(normalizeCode('123 456')).toBe('123456')
    expect(normalizeCode('12-34-56-78-90-12')).toBe('1234567890')
  })
})
