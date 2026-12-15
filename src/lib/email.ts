/** Loose check that catches typos before we call Supabase. */
export function isPlausibleEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}

/** Supabase's default minimum is 6; we ask for 8 so accounts holding health data start reasonably strong. */
export const MIN_PASSWORD_LENGTH = 8

/** Returns a message for a too-weak password, or null when it is acceptable. */
export function passwordProblem(value: string): string | null {
  if (value.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`
  return null
}
