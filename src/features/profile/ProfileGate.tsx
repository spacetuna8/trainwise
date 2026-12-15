import type { SupabaseClient } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { OnboardingInput } from '../../lib/profile'
import type { PlannedProgram } from '../../lib/programs'
import type { EditDay } from '../../lib/routineEdit'
import { deleteDay as removeDay, moveDayUp as saveMove, saveDay as storeDay, startProgram as saveProgram } from '../train/api'
import { createExercise as storeExercise, loadProfile, logWeight as saveWeight, saveOnboarding, type ProfileData } from './api'
import { ProfileContext, type ProfileState } from './context'
import { Onboarding } from './Onboarding'

/** Loads the signed-in user's profile and shows onboarding until it is complete (or while editing it). */
export function ProfileGate({ client, userId, children }: { client: SupabaseClient; userId: string; children: ReactNode }) {
  const [data, setData] = useState<ProfileData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)

  const reload = useCallback(
    () =>
      loadProfile(client, userId).then(
        (d) => {
          setError(null)
          setData(d)
        },
        (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
      ),
    [client, userId],
  )

  useEffect(() => {
    void reload()
  }, [reload])

  const save = useCallback(
    async (input: OnboardingInput) => {
      await saveOnboarding(client, userId, input, data?.latestWeightKg ?? null, data?.targets ?? null)
      await reload()
      setEditing(false)
    },
    [client, userId, data, reload],
  )

  const startProgram = useCallback(
    async (plan: PlannedProgram) => {
      await saveProgram(client, userId, plan)
      await reload()
    },
    [client, userId, reload],
  )

  const logWeight = useCallback(
    async (kg: number) => {
      await saveWeight(client, userId, kg)
      await reload()
    },
    [client, userId, reload],
  )

  const moveDayUp = useCallback(
    async (index: number) => {
      if (!data?.program) return
      await saveMove(client, data.program, index)
      await reload()
    },
    [client, data, reload],
  )

  const saveDay = useCallback(
    async (day: EditDay) => {
      if (!data?.program) return
      await storeDay(client, userId, data.program, day)
      await reload()
    },
    [client, userId, data, reload],
  )

  const deleteDay = useCallback(
    async (dayId: string) => {
      if (!data?.program) return
      await removeDay(client, data.program, dayId)
      await reload()
    },
    [client, data, reload],
  )

  const createExercise = useCallback((input: Parameters<ProfileState['createExercise']>[0]) => storeExercise(client, userId, input), [client, userId])

  const value = useMemo<ProfileState | null>(
    () => (data ? { ...data, save, startProgram, logWeight, moveDayUp, saveDay, deleteDay, createExercise, reload, editing, setEditing } : null),
    [data, save, startProgram, logWeight, moveDayUp, saveDay, deleteDay, createExercise, reload, editing],
  )

  if (error)
    return (
      <main className="screen auth">
        <h1>Can't load your profile</h1>
        <p className="error" role="alert">
          {error}
        </p>
        <button className="primary" type="button" onClick={() => void reload()}>
          Try again
        </button>
      </main>
    )
  if (!value) return <main className="screen auth" aria-busy="true" />

  const needsOnboarding = !value.profile?.onboarded_at
  const form = (
    <Onboarding
      initial={value.profile}
      latestWeightKg={value.latestWeightKg}
      onSave={save}
      onCancel={needsOnboarding ? undefined : () => setEditing(false)}
    />
  )
  return (
    <ProfileContext.Provider value={value}>
      {needsOnboarding ? (
        form
      ) : (
        <>
          {/* The app stays mounted while editing, so you return to the same tab afterwards. */}
          <div hidden={editing}>{children}</div>
          {editing && form}
        </>
      )}
    </ProfileContext.Provider>
  )
}
