import { createContext, useContext } from 'react'
import type { Draft, PlannedDay, recap, summarize } from '../../lib/workout'

export type WorkoutSummary = ReturnType<typeof summarize> & ReturnType<typeof recap> & { day_name: string; minutes: number }

export type WorkoutState = {
  draft: Draft | null
  /** starting: loading history; saving: sending; pending: saved on the phone, not yet in the cloud. */
  status: 'idle' | 'starting' | 'saving' | 'pending'
  error: string | null
  notice: string | null
  /** Set right after a successful save, for the summary screen. */
  saved: WorkoutSummary | null
  start: (day: PlannedDay) => Promise<void>
  update: (fn: (d: Draft) => Draft) => void
  finish: () => Promise<void>
  reopen: () => void
  discard: () => void
  closeSummary: () => void
}

export const WorkoutContext = createContext<WorkoutState | null>(null)

export function useWorkout(): WorkoutState {
  const v = useContext(WorkoutContext)
  if (!v) throw new Error('useWorkout must be used inside WorkoutProvider')
  return v
}
