import { createContext, useContext } from 'react'
import type { ProfileData } from './api'
import type { OnboardingInput } from '../../lib/profile'
import type { PlannedProgram } from '../../lib/programs'

export type ProfileState = ProfileData & {
  save: (input: OnboardingInput) => Promise<void>
  startProgram: (plan: PlannedProgram) => Promise<void>
  /** Adds a weigh-in (kg). */
  logWeight: (kg: number) => Promise<void>
  /** Moves a program day one place up in the rotation. */
  moveDayUp: (index: number) => Promise<void>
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
