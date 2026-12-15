import { createContext, useContext } from 'react'
import type { ProfileData } from './api'
import type { OnboardingInput } from '../../lib/profile'

export type ProfileState = ProfileData & {
  save: (input: OnboardingInput) => Promise<void>
  editing: boolean
  setEditing: (v: boolean) => void
}

export const ProfileContext = createContext<ProfileState | null>(null)

export function useProfile(): ProfileState {
  const v = useContext(ProfileContext)
  if (!v) throw new Error('useProfile must be used inside the signed-in app')
  return v
}
