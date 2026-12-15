import type { SupabaseClient } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { buildDraft, recap, summarize, type Draft, type PlannedDay } from '../../lib/workout'
import { useProfile } from '../profile/context'
import { readDraft, writeDraft } from './draftStore'
import { WorkoutContext, type WorkoutState, type WorkoutSummary } from './workoutContext'
import { loadHistory, saveWorkout } from './workoutApi'

/** Owns the workout in progress: kept on the phone while you train, saved (with retry) when you finish. */
export function WorkoutProvider({ client, userId, children }: { client: SupabaseClient; userId: string; children: ReactNode }) {
  const { program, reload } = useProfile()
  const [draft, setDraftState] = useState<Draft | null>(() => readDraft(userId))
  const [status, setStatus] = useState<WorkoutState['status']>(() => (readDraft(userId)?.finished_at ? 'pending' : 'idle'))
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [saved, setSaved] = useState<WorkoutSummary | null>(null)
  const saving = useRef(false)

  const setDraft = useCallback(
    (d: Draft | null) => {
      writeDraft(userId, d)
      setDraftState(d)
    },
    [userId],
  )

  const send = useCallback(
    async (d: Draft) => {
      if (saving.current) return
      saving.current = true
      setStatus('saving')
      setError(null)
      try {
        await saveWorkout(client, userId, d)
        const minutes = Math.max(1, Math.round((Date.parse(d.finished_at!) - Date.parse(d.started_at)) / 60000))
        setSaved({ ...summarize(d), ...recap(d), day_name: d.day_name, minutes })
        setDraft(null)
        setStatus('idle')
        await reload().catch(() => undefined)
      } catch (e) {
        setStatus('pending')
        const msg = e instanceof Error ? e.message : String(e)
        const offline = (typeof navigator !== 'undefined' && navigator.onLine === false) || /fetch|network|timeout/i.test(msg)
        setError(
          offline
            ? "No connection right now. Your workout is safe on this phone and will be saved when you're back online."
            : `The server didn't accept this workout (${msg}). It's still on this phone: keep editing to fix it, or discard it.`,
        )
      } finally {
        saving.current = false
      }
    },
    [client, userId, setDraft, reload],
  )

  // A finished workout that couldn't be saved yet: try again on open and whenever the phone comes back online.
  useEffect(() => {
    const retry = () => {
      const d = readDraft(userId)
      if (d?.finished_at) void send(d)
    }
    const t = setTimeout(retry, 0)
    window.addEventListener('online', retry)
    return () => {
      clearTimeout(t)
      window.removeEventListener('online', retry)
    }
  }, [userId, send])

  const start = useCallback(
    async (day: PlannedDay) => {
      setStatus('starting')
      setNotice(null)
      setSaved(null)
      let history: Awaited<ReturnType<typeof loadHistory>> = []
      try {
        history = await loadHistory(client, day.exercises.map((e) => e.exercise_slug))
      } catch {
        setNotice("Couldn't load your past sets, so there are no weight suggestions this time. Logging works as normal.")
      }
      setDraft(buildDraft({ id: crypto.randomUUID(), programId: program?.id ?? null, day, history, now: new Date() }))
      setStatus('idle')
    },
    [client, program, setDraft],
  )

  const update = useCallback(
    (fn: (d: Draft) => Draft) =>
      setDraftState((prev) => {
        if (!prev) return prev
        const next = fn(prev)
        writeDraft(userId, next)
        return next
      }),
    [userId],
  )

  const finish = useCallback(async () => {
    if (!draft) return
    const d = draft.finished_at ? draft : { ...draft, finished_at: new Date().toISOString() }
    setDraft(d)
    await send(d)
  }, [draft, setDraft, send])

  /** Back from the finished screen to editing, e.g. after the server rejected a set. */
  const reopen = useCallback(() => {
    if (!draft) return
    setDraft({ ...draft, finished_at: null })
    setStatus('idle')
    setError(null)
  }, [draft, setDraft])

  const discard = useCallback(() => {
    setDraft(null)
    setStatus('idle')
    setError(null)
    setNotice(null)
  }, [setDraft])

  const value = useMemo<WorkoutState>(
    () => ({ draft, status, error, notice, saved, start, update, finish, reopen, discard, closeSummary: () => setSaved(null) }),
    [draft, status, error, notice, saved, start, update, finish, reopen, discard],
  )
  return <WorkoutContext.Provider value={value}>{children}</WorkoutContext.Provider>
}
