/** Loose check that catches typos before we ask Supabase to send a code. */
export function isPlausibleEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}

/** Supabase email codes are 6 digits by default; allow 6 to 10 in case the project setting changes. */
export function normalizeCode(value: string): string {
  return value.replace(/\D/g, '').slice(0, 10)
}
