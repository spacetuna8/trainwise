import { useEffect, useState } from 'react'
import { exerciseName } from '../../lib/programs'
import { applyDeload, isPb, MAX_SETS, RPE_CHOICES, type DraftExercise, type DraftSet } from '../../lib/workout'
import { useWorkout } from './workoutContext'

const kg = (n: number) => `${Math.round(n * 100) / 100}`
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/** Full-screen workout logger. Big inputs and buttons for one-handed use between sets. */
export function Logger() {
  const w = useWorkout()
  const [restEnd, setRestEnd] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  useEffect(() => {
    if (restEnd == null) return
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [restEnd])

  if (w.saved && !w.draft) {
    const s = w.saved
    return (
      <main className="screen logger">
        <h1>Workout saved</h1>
        <p className="sub">
          {s.day_name} · {s.minutes} min
        </p>
        <section className="card" aria-label="Workout summary">
          <dl className="summary">
            <dt>Exercises</dt>
            <dd>{s.exercises}</dd>
            <dt>Sets</dt>
            <dd>{s.sets}</dd>
            <dt>Volume</dt>
            <dd>{s.volume_kg.toLocaleString('en-GB')} kg</dd>
            <dt>New bests</dt>
            <dd>{s.pbs}</dd>
          </dl>
        </section>
        <div className="form">
          <button className="primary" type="button" onClick={w.closeSummary}>
            Done
          </button>
        </div>
      </main>
    )
  }

  const d = w.draft
  if (!d) return null

  if (d.finished_at)
    return (
      <main className="screen logger">
        <h1>{d.day_name}</h1>
        <p className="sub">Finished · {w.status === 'saving' ? 'saving…' : 'waiting to save'}</p>
        {w.error && (
          <p className="error" role="alert">
            {w.error}
          </p>
        )}
        <div className="form">
          <button className="primary" type="button" disabled={w.status === 'saving'} onClick={() => void w.finish()}>
            {w.status === 'saving' ? 'Saving…' : 'Try again now'}
          </button>
          <button className="secondary" type="button" disabled={w.status === 'saving'} onClick={w.reopen}>
            Keep editing
          </button>
          {confirmDiscard ? (
            <button type="button" className="secondary danger" onClick={w.discard}>
              Yes, discard this workout
            </button>
          ) : (
            <button type="button" className="link" onClick={() => setConfirmDiscard(true)}>
              Discard workout
            </button>
          )}
        </div>
      </main>
    )

  const restLeft = restEnd == null ? 0 : Math.max(0, Math.ceil((restEnd - now) / 1000))

  const setEx = (i: number, fn: (ex: DraftExercise) => DraftExercise) =>
    w.update((dr) => ({ ...dr, exercises: dr.exercises.map((ex, j) => (j === i ? fn(ex) : ex)) }))
  const setSet = (i: number, k: number, patch: Partial<DraftSet>) =>
    setEx(i, (ex) => ({ ...ex, sets: ex.sets.map((s, j) => (j === k ? { ...s, ...patch } : s)) }))

  function toggleDone(i: number, k: number) {
    const s = d!.exercises[i].sets[k]
    if (s.done_at) return setSet(i, k, { done_at: null })
    setSet(i, k, { done_at: new Date().toISOString() })
    // Carry the weight forward to the next empty set, the usual case.
    const next = d!.exercises[i].sets[k + 1]
    if (next && !next.done_at && next.weight === '' && s.weight !== '') setSet(i, k + 1, { weight: s.weight })
    const t = Date.now()
    setNow(t)
    setRestEnd(t + d!.exercises[i].rest_s * 1000)
  }

  const doneSets = d.exercises.reduce((n, ex) => n + ex.sets.filter((s) => s.done_at).length, 0)

  return (
    <main className="screen logger">
      <h1>{d.day_name}</h1>
      <p className="sub">Started {new Date(d.started_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</p>
      {w.notice && <p className="notice">{w.notice}</p>}

      {d.exercises.map((ex, i) => (
        <section key={`${ex.exercise_slug}-${i}`} className="card exercise" aria-label={exerciseName(ex.exercise_slug)}>
          <h2>{exerciseName(ex.exercise_slug)}</h2>
          <p className="rx">
            {ex.sets.length} × {ex.rep_min}–{ex.rep_max} @ RPE {ex.target_rpe}
          </p>
          {ex.last.length > 0 && (
            <p className="note">
              Last time: {ex.last.map((s) => `${kg(s.weight_kg)}×${s.reps}${s.rpe != null ? ` @${s.rpe}` : ''}`).join(', ')}
            </p>
          )}
          {ex.suggestion && <p className="note ink">{ex.suggestion.reason}</p>}
          {ex.deload && (
            <div className="deload" role="group" aria-label="Lighter week">
              <p className="note">
                No new best in your last 3 sessions. A lighter week often gets progress going again: {kg(ex.deload.weight_kg)} kg for {ex.deload.sets} sets.
              </p>
              <div className="row-buttons">
                <button type="button" className="secondary" onClick={() => setEx(i, applyDeload)}>
                  Take lighter week
                </button>
                <button type="button" className="link" onClick={() => setEx(i, (x) => ({ ...x, deload: null }))}>
                  Skip
                </button>
              </div>
            </div>
          )}

          <div className="sets">
            <div className="set-head" aria-hidden="true">
              <span>Set</span>
              <span>kg</span>
              <span>Reps</span>
              <span />
            </div>
            {ex.sets.map((s, k) => {
              const label = `${exerciseName(ex.exercise_slug)} set ${k + 1}`
              return (
                <div key={k} className={`set${s.done_at ? ' done' : ''}`}>
                  <div className="set-row">
                    <span className="set-no">{k + 1}</span>
                    <input
                      aria-label={`${label} weight in kg`}
                      inputMode="decimal"
                      value={s.weight}
                      placeholder="kg"
                      onChange={(e) => setSet(i, k, { weight: e.target.value })}
                    />
                    <input aria-label={`${label} reps`} inputMode="numeric" value={s.reps} onChange={(e) => setSet(i, k, { reps: e.target.value })} />
                    <button type="button" className="check" aria-pressed={Boolean(s.done_at)} aria-label={`${label} done`} onClick={() => toggleDone(i, k)}>
                      ✓
                    </button>
                  </div>
                  {s.done_at && (
                    <div className="rpe" role="group" aria-label={`${label} RPE`}>
                      <span>RPE</span>
                      {RPE_CHOICES.map((r) => (
                        <button key={r} type="button" aria-pressed={s.rpe === r} onClick={() => setSet(i, k, { rpe: s.rpe === r ? null : r })}>
                          {r}
                        </button>
                      ))}
                      {isPb(ex, s) && <strong className="pb">New best</strong>}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          {ex.sets.length < MAX_SETS && (
            <button
              type="button"
              className="link"
              onClick={() => setEx(i, (x) => ({ ...x, sets: [...x.sets, { ...(x.sets.at(-1) ?? { weight: '', reps: String(x.rep_min) }), rpe: null, done_at: null }] }))}
            >
              + Add set
            </button>
          )}
        </section>
      ))}

      <p className="note">RPE: how hard the set was. 10 = no more reps possible, 8 = about 2 more in the tank.</p>

      <div className="form">
        <button className="primary" type="button" disabled={doneSets === 0 || w.status === 'saving'} onClick={() => void w.finish()}>
          {w.status === 'saving' ? 'Saving…' : 'Finish workout'}
        </button>
        {confirmDiscard ? (
          <div className="row-buttons">
            <button type="button" className="secondary danger" onClick={w.discard}>
              Yes, discard
            </button>
            <button type="button" className="link" onClick={() => setConfirmDiscard(false)}>
              Keep logging
            </button>
          </div>
        ) : (
          <button type="button" className="link" onClick={() => setConfirmDiscard(true)}>
            Discard workout
          </button>
        )}
      </div>

      {restEnd != null && (
        <div className="rest" role="timer" aria-label="Rest timer">
          <span>{restLeft > 0 ? `Rest ${clock(restLeft)}` : 'Rest done: next set'}</span>
          <button type="button" onClick={() => setRestEnd((e) => (e ?? Date.now()) + 30000)}>
            +30 s
          </button>
          <button type="button" onClick={() => setRestEnd(null)}>
            {restLeft > 0 ? 'Skip' : 'Close'}
          </button>
        </div>
      )}
    </main>
  )
}
