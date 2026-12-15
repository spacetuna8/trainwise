import { createContext, useContext } from 'react'
import type { ProfileData } from './api'
import type { OnboardingInput } from '../../lib/profile'
import type { PlannedProgram } from '../../lib/programs'
import type { EditDay } from '../../lib/routineEdit'
import type { CustomMuscle } from '../../lib/exercises'

export type ProfileState = ProfileData & {
  save: (input: OnboardingInput) => Promise<void>
  startProgram: (plan: PlannedProgram) => Promise<void>
  /** Adds a weigh-in (kg). */
  logWeight: (kg: number) => Promise<void>
  /** Moves a program day one place up in the rotation. */
  moveDayUp: (index: number) => Promise<void>
  /** Saves a new or edited routine (program day). */
  saveDay: (day: EditDay) => Promise<void>
  /** Deletes a routine; past workouts stay. */
  deleteDay: (dayId: string) => Promise<void>
  /** Adds the user's own exercise; returns its slug. */
  createExercise: (input: { name: string; muscle: CustomMuscle; bodyweight: boolean }) => Promise<string>
  reload: () => Promise<void>
  editing: boolean
  setEditing: (v: boolean) => void
}

export const ProfileContext = createContext<ProfileState | null>(null)

export function useProfile(): ProfileState {
  const v = useContext(ProfileContext)
  if (!v) throw new Error('useProfile must be used inside the signed-in app')
  return v
}
