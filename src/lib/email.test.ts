import { describe, expect, it } from 'vitest'
import { isPlausibleEmail, passwordProblem } from './email'

describe('email helpers', () => {
  it('accepts normal addresses and rejects typos', () => {
    expect(isPlausibleEmail('noah@example.com')).toBe(true)
    expect(isPlausibleEmail('  noah@example.de ')).toBe(true)
    expect(isPlausibleEmail('noah@example')).toBe(false)
    expect(isPlausibleEmail('noah example.com')).toBe(false)
  })

  it('requires at least 8 characters for a new password', () => {
    expect(passwordProblem('short')).toMatch(/8 characters/)
    expect(passwordProblem('longenough')).toBeNull()
  })
})
