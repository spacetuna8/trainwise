import type { Draft } from '../../lib/workout'

// The workout in progress is kept on the phone until it is saved. Health data stays on the device and in the
// user's own database rows; nothing here is sent anywhere else.
const key = (userId: string) => `trainwise-workout-v1:${userId}`

export function readDraft(userId: string): Draft | null {
  try {
    const raw = localStorage.getItem(key(userId))
    const d = raw ? (JSON.parse(raw) as Draft) : null
    return d && d.v === 1 ? d : null
  } catch {
    return null
  }
}

export function writeDraft(userId: string, d: Draft | null) {
  try {
    if (d) localStorage.setItem(key(userId), JSON.stringify(d))
    else localStorage.removeItem(key(userId))
  } catch {
    // Storage full or blocked (private mode): the workout still works, it just won't survive a reload.
  }
}

/** Removes every saved workout draft on this device (on sign-out, so a shared phone keeps nothing). */
export function clearAllDrafts() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('trainwise-workout-v1:')) localStorage.removeItem(k)
  } catch {
    // ignore
  }
}
