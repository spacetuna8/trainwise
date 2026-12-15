import { useMemo, useState } from 'react'
import { PROGRAM_OPTIONS } from '../../lib/programs'
import { useProfile } from '../profile/context'
import { agoLabel, dayKey, previewRows } from '../../lib/today'
import { nextDay } from './nextDay'
import { RoutineEditor } from './RoutineEditor'
import type { EditDay } from '../../lib/routineEdit'
import { weekdayName } from './weekday'
import { toPlannedDay } from './api'
import { DayCard } from './DayCard'
import { useWorkout } from './workoutContext'

export function TrainScreen() {
  const { profile: p, program, startProgram, recentSessions, training, moveDayUp, saveDay, deleteDay, createExercise } = useProfile()
  const [editing, setEditing] = useState<EditDay | null>(null)
  const workout = useWorkout()
  const [previewing, setPreviewing] = useState(false)
  const [choice, setChoice] = useState(PROGRAM_OPTIONS[0].key)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [now] = useState(() => new Date())
  const today = now.getDay()

  const ready = Boolean(p?.experience && p.session_minutes && p.training_weekdays.length > 0)
  const plan = useMemo(() => {
    if (!p?.experience || !p.session_minutes || p.training_weekdays.length === 0) return null
    const opt = PROGRAM_OPTIONS.find((o) => o.key === choice) ?? PROGRAM_OPTIONS[0]
    return opt.build({ trainingWeekdays: p.training_weekdays, equipment: p.equipment, experience: p.experience, sessionMinutes: p.session_minutes })
  }, [p, choice])

  async function start() {
    if (!plan) return
    setBusy(true)
    setError(null)
    try {
      await startProgram(plan)
      setPreviewing(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
    setBusy(false)
  }

  if (!ready && !program)
    return (
      <>
        <h1>Routines</h1>
        <p className="sub">Finish your profile to get a program.</p>
      </>
    )

  if (!program || previewing)
    return (
      <>
        <h1>{program ? 'Change program' : 'Pick your program'}</h1>
        <fieldset className="field picker">
          <legend>Program</legend>
          <div className="choices">
            {PROGRAM_OPTIONS.map((o) => (
              <button key={o.key} type="button" aria-pressed={choice === o.key} onClick={() => setChoice(o.key)}>
                <strong>{o.label}</strong>
                <span>{o.description}</span>
              </button>
            ))}
          </div>
        </fieldset>
        {plan && (
          <>
            <p className="sub">{plan.name}</p>
            {plan.days.map((d, i) => (
              <DayCard key={d.position} day={d} index={i} />
            ))}
            {plan.notes.map((n) => (
              <p key={n} className="note">
                {n}
              </p>
            ))}
          </>
        )}
        <p className="note">RPE is effort from 1 to 10: RPE 8 means you could have done about 2 more reps.</p>
        <div className="form">
          <button className="primary" type="button" onClick={() => void start()} disabled={busy || !plan}>
            {busy ? 'Saving…' : program ? 'Switch to this program' : 'Start this program'}
          </button>
          {program && (
            <button className="link" type="button" onClick={() => setPreviewing(false)}>
              Keep my current program
            </button>
          )}
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </>
    )

  const tz = p?.time_zone || 'Europe/Zurich'
  const todayKey = dayKey(now, tz)
  const nextIndex = nextDay(program, recentSessions, today)
  const rotation = program.schedule === 'rotation'
  const lastOf = (dayId: string) => {
    const s = recentSessions.find((x) => x.program_day_id === dayId)
    return s ? dayKey(s.started_at, tz) : null
  }
  async function moveUp(i: number) {
    setError(null)
    try {
      await moveDayUp(i)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <>
      {editing && (
        <RoutineEditor
          initial={editing}
          canDelete={Boolean(editing.id) && program.days.length > 1}
          onSave={saveDay}
          onDelete={() => deleteDay(editing.id!)}
          onClose={() => setEditing(null)}
          onCreate={createExercise}
        />
      )}
      <div className="routines-head">
        <h1 className="serif l">Routines</h1>
        {rotation && (
          <button type="button" className="pill-outline" onClick={() => setEditing({ id: null, name: '', exercises: [] })}>
            + New routine
          </button>
        )}
      </div>
      <p className="hint">{rotation ? 'Rotation goes top to bottom. Use ↑ to reorder.' : 'Each day is on its own weekday.'}</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {program.days.map((d, i) => {
        const isNext = i === nextIndex
        const rows = previewRows(d.exercises, training.history)
        const sets = d.exercises.reduce((n, e) => n + e.sets, 0)
        return (
          <section key={d.id} className="routine" aria-label={d.name}>
            <div className="routine-top">
              <div className="stack">
                <div className="title-row">
                  <span className="serif m">{d.name}</span>
                  {isNext && <span className="badge">NEXT</span>}
                </div>
                <span className="kicker ink3">
                  {d.weekday != null && !rotation ? `${weekdayName(d.weekday).toUpperCase()} · ` : ''}
                  {d.exercises.length} EXERCISE{d.exercises.length === 1 ? '' : 'S'} · {sets} SET{sets === 1 ? '' : 'S'} · LAST {agoLabel(lastOf(d.id), todayKey)}
                </span>
              </div>
              {rotation && i > 0 && (
                <button type="button" className="round" aria-label={`Move ${d.name} up`} onClick={() => void moveUp(i)}>
                  ↑
                </button>
              )}
            </div>
            <div className="rows3 tight">
              {rows.map((r) => (
                <div key={r.slug} className="row">
                  <span>{r.name}</span>
                  <span className="ink2">{r.scheme}</span>
                  <span className="ink3">{r.rest}</span>
                </div>
              ))}
            </div>
            <div className="start-row">
            <button
              type="button"
              className={isNext ? 'start-btn next' : 'start-btn'}
              disabled={workout.status === 'starting'}
              onClick={() => void workout.start(toPlannedDay(d))}
              aria-label={`Start ${d.name}`}
            >
              Start
            </button>
            <button
              type="button"
              className="start-btn edit"
              aria-label={`Edit ${d.name}`}
              onClick={() => setEditing({ id: d.id, name: d.name, exercises: d.exercises.map(({ exercise_slug, sets, rep_min, rep_max, target_rpe, rest_s }) => ({ exercise_slug, sets, rep_min, rep_max, target_rpe, rest_s })) })}
            >
              Edit
            </button>
            </div>
          </section>
        )
      })}
      <button type="button" className="link change-program" onClick={() => setPreviewing(true)}>
        Change program
      </button>
    </>
  )
}
