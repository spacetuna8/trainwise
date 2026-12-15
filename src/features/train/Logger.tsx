import { useEffect, useRef, useState } from 'react'
import { exerciseName } from '../../lib/programs'
import { exerciseBySlug } from '../../lib/exercises'
import { dayKey, mmss, weekStreak } from '../../lib/today'
import { useProfile } from '../profile/context'
import { applyDeload, cascadeWeight, isPb, MAX_SETS, prevLabel, removeSet, RPE_CHOICES, schemeLabel, toggleWarmup, type DraftExercise, type DraftSet } from '../../lib/workout'
import { FocusView } from './FocusView'
import { useWorkout } from './workoutContext'

const kg = (n: number) => `${Math.round(n * 100) / 100}`

/** Full-screen workout logger. Big inputs and buttons for one-handed use between sets. */
export function Logger({ onHide }: { onHide?: () => void }) {
  const w = useWorkout()
  const { profile, targets, training } = useProfile()
  const [now, setNow] = useState(() => Date.now())
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  const [rpeOpen, setRpeOpen] = useState<string | null>(null)
  const [mode, setModeState] = useState<'list' | 'focus'>(() => (localStorage.getItem('trainwise-logger-mode') === 'focus' ? 'focus' : 'list'))
  const setMode = (m: 'list' | 'focus') => {
    localStorage.setItem('trainwise-logger-mode', m)
    setModeState(m)
  }
  const focusW = useRef<{ i: number; k: number; w: string } | null>(null)

  // Ticks the session clock and the rest timer.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  if (w.saved && !w.draft) {
    const s = w.saved
    const tz = profile?.time_zone || 'Europe/Zurich'
    const goal = targets?.sessions_per_week || 3
    const week = weekStreak(training.sessionStarts.map((x) => dayKey(x, tz)), goal, dayKey(new Date(now), tz))
    const left = Math.max(0, goal - week.thisWeek)
    return (
      <main className="logger2 done-screen">
        <div className="ds-body">
          <span className="kicker accent">SESSION COMPLETE</span>
          <h1 className="serif xl">{s.day_name}</h1>
          <div className="ds-cells" role="region" aria-label="Workout summary">
            <div>
              <span className="kicker">DURATION</span>
              <span className="serif">{s.minutes} min</span>
            </div>
            <div>
              <span className="kicker">SETS</span>
              <span className="serif">{s.sets}</span>
            </div>
            <div>
              <span className="kicker">VOLUME KG</span>
              <span className="serif">{s.volume_kg.toLocaleString('en-GB')}</span>
            </div>
          </div>
          <div className="ds-goal">
            <div className="stack">
              <span className="kicker">WEEKLY GOAL</span>
              <span>{left === 0 ? `Goal reached: ${week.thisWeek} of ${goal} this week` : `${week.thisWeek} of ${goal} this week · ${left} to go`}</span>
            </div>
            <div className="streak">
              <span className="serif l">{week.streak}</span>
              <span className="kicker">WEEK STREAK</span>
            </div>
          </div>
          <div className="stack ds-list">
            <span className="kicker">RECORDS</span>
            {s.prs.length === 0 && <span className="ink2">No new bests this time. Bests count working sets only.</span>}
            {s.prs.map((p) => (
              <div key={p.slug} className="ds-pr">
                <span>▲ {exerciseName(p.slug)}</span>
                <span className="kicker accent-ink">EST. 1RM</span>
                <span className="serif accent">{kg(p.e1rm)}</span>
              </div>
            ))}
          </div>
          <div className="stack ds-list">
            <span className="kicker">LOGGED</span>
            {s.logged.map((l) => (
              <div key={l.slug} className="ds-row">
                <span>{exerciseName(l.slug)}</span>
                <span className="kicker">{l.line}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="ds-foot">
          <button className="cta center" type="button" onClick={w.closeSummary}>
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

  const restEnd = d.rest?.end ?? null
  const restTotal = d.rest?.total ?? 0
  const setRest = (r: { end: number; total: number } | null) => w.update((dr) => ({ ...dr, rest: r }))
  const addRest = (sec: number) => d.rest && setRest({ ...d.rest, end: Math.max(Date.now(), d.rest.end + sec * 1000) })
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
    if (next && !next.done_at && next.weight === '' && s.weight !== '' && !s.wu) setSet(i, k + 1, { weight: s.weight })
    const t = Date.now()
    setNow(t)
    setRest({ end: t + d!.exercises[i].rest_s * 1000, total: d!.exercises[i].rest_s })
    if (!s.wu) setRpeOpen(`${i}-${k}`)
  }

  const allSets = d.exercises.reduce((n, ex) => n + ex.sets.length, 0)
  const doneSets = d.exercises.reduce((n, ex) => n + ex.sets.filter((s) => s.done_at).length, 0)
  const elapsed = Math.max(0, Math.floor((now - Date.parse(d.started_at)) / 1000))
  const clockLong = `${elapsed >= 3600 ? `${Math.floor(elapsed / 3600)}:` : ''}${String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`
  const nextUp = (() => {
    for (const ex of d.exercises) {
      const k = ex.sets.findIndex((s) => !s.done_at)
      if (k >= 0) return `${exerciseName(ex.exercise_slug)} · ${ex.sets[k].wu ? 'warm-up' : `set ${ex.sets.slice(0, k + 1).filter((s) => !s.wu).length}`}`
    }
    return 'All sets done: tap Finish'
  })()

  return (
    <main className="logger2">
      <header className="lg-top">
        {onHide ? (
          <button type="button" className="lg-back" aria-label="Back to Today" onClick={onHide}>
            ‹ TODAY
          </button>
        ) : (
          <span />
        )}
        <span className="lg-clock" aria-label="Workout time">
          {clockLong}
        </span>
        <button type="button" className="lg-finish" disabled={doneSets === 0 || w.status === 'saving'} onClick={() => void w.finish()} aria-label="Finish workout">
          {w.status === 'saving' ? 'Saving…' : 'Finish'}
        </button>
      </header>
      <div className="lg-head">
        <div className="spread center">
          <div className="stack">
            <h1 className="serif m">{d.day_name}</h1>
            <span className="kicker">
              {doneSets}/{allSets} SETS · <span className="accent">● SAVED ON PHONE</span>
            </span>
          </div>
          <div className="seg2" role="group" aria-label="Workout view">
            {(['list', 'focus'] as const).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
                {m.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className="lg-progress" aria-hidden="true">
          <span style={{ width: `${allSets ? (doneSets / allSets) * 100 : 0}%` }} />
        </div>
      </div>

      {mode === 'focus' && restLeft > 0 && (
        <div className="rest-full" role="timer" aria-label="Rest timer">
          <span className="rf-k">REST</span>
          <span className="serif rf-time">{mmss(restLeft)}</span>
          <div className="lg-progress rf-bar" aria-hidden="true">
            <span style={{ width: `${restTotal ? Math.min(100, (restLeft / restTotal) * 100) : 0}%` }} />
          </div>
          <div className="stack rf-next">
            <span className="kicker ink3">UP NEXT</span>
            <span>{nextUp}</span>
          </div>
          <div className="rf-btns">
            <button type="button" onClick={() => addRest(-15)}>
              −15
            </button>
            <button type="button" onClick={() => addRest(30)}>
              +30
            </button>
            <button type="button" className="solid" onClick={() => setRest(null)}>
              SKIP
            </button>
          </div>
          <span className="kicker ink3">TIMER IS SAVED · KEEPS RUNNING IF YOU LEAVE THE APP</span>
        </div>
      )}

      {mode === 'list' && restEnd != null && restLeft > 0 && (
        <div className="lg-rest" role="timer" aria-label="Rest timer">
          <div className="stack">
            <span className="lg-rest-k">REST · NEXT</span>
            <span className="lg-rest-next">{nextUp}</span>
          </div>
          <span className="serif l">{mmss(restLeft)}</span>
          <button type="button" className="soft" onClick={() => addRest(30)}>
            +30
          </button>
          <button type="button" className="solid" onClick={() => setRest(null)}>
            SKIP
          </button>
          <span className="lg-rest-bar" style={{ width: `${restTotal ? Math.min(100, (restLeft / restTotal) * 100) : 0}%` }} />
        </div>
      )}

      {mode === 'focus' && <FocusView draft={d} setEx={setEx} setSet={setSet} toggleDone={toggleDone} finish={() => void w.finish()} />}

      {mode === 'list' && <div className="lg-list">
        {w.notice && <p className="notice">{w.notice}</p>}
        {d.exercises.map((ex, i) => {
          const name = exerciseName(ex.exercise_slug)
          const bw = (exerciseBySlug(ex.exercise_slug)?.needs.length ?? 1) === 0
          let n = 0
          return (
            <section key={`${ex.exercise_slug}-${i}`} className="lg-ex" aria-label={name}>
              <div className="spread">
                <span className="lg-name">
                  <span className="ink3">{String(i + 1).padStart(2, '0')}</span> {name}
                </span>
                <span className="kicker nowrap">
                  {schemeLabel(ex)} · {mmss(ex.rest_s)}
                </span>
              </div>
              {ex.suggestion && <span className="lg-sug">{ex.suggestion.reason}</span>}
              {ex.deload && (
                <div className="lg-deload" role="group" aria-label="Lighter week">
                  <span>
                    No new best in 3 sessions. Lighter week: {kg(ex.deload.weight_kg)} kg × {ex.deload.sets} sets.
                  </span>
                  <button type="button" onClick={() => setEx(i, applyDeload)}>
                    Take it
                  </button>
                  <button type="button" onClick={() => setEx(i, (x) => ({ ...x, deload: null }))}>
                    Skip
                  </button>
                </div>
              )}
              <div className="lg-grid lg-label" aria-hidden="true">
                <span className="c">SET</span>
                <span>PREV</span>
                <span className="c">{bw ? '+KG' : 'KG'}</span>
                <span className="c">REPS</span>
                <span />
                <span />
              </div>
              {ex.sets.map((s, k) => {
                const no = s.wu ? 'W' : String(++n)
                const label = `${name} ${s.wu ? 'warm-up set' : `set ${no}`}`
                const key = `${i}-${k}`
                const showRpe = Boolean(s.done_at) && !s.wu && (rpeOpen === key || s.rpe == null)
                return (
                  <div key={k} className={`lg-set${s.done_at ? ' done' : ''}`}>
                    <div className="lg-grid">
                      <button type="button" className={s.wu ? 'lg-no wu' : 'lg-no'} aria-pressed={Boolean(s.wu)} aria-label={`${label}: warm-up`} onClick={() => setEx(i, (x) => toggleWarmup(x, k))}>
                        {no}
                      </button>
                      <span className="lg-prev">{prevLabel(ex, k)}</span>
                      <input
                        aria-label={`${label} weight in kg`}
                        inputMode="decimal"
                        autoComplete="off"
                        value={s.weight}
                        placeholder={bw ? 'BW' : ''}
                        onFocus={() => (focusW.current = { i, k, w: s.weight })}
                        onBlur={(e) => {
                          const f = focusW.current
                          focusW.current = null
                          if (f && f.i === i && f.k === k) setEx(i, (x) => cascadeWeight(x, k, f.w, e.target.value))
                        }}
                        onChange={(e) => setSet(i, k, { weight: e.target.value.replace(',', '.') })}
                      />
                      <input aria-label={`${label} reps`} inputMode="numeric" autoComplete="off" value={s.reps} onChange={(e) => setSet(i, k, { reps: e.target.value })} />
                      <button type="button" className="lg-check" aria-pressed={Boolean(s.done_at)} aria-label={`${label} done`} onClick={() => toggleDone(i, k)}>
                        ✓
                      </button>
                      <button type="button" className="lg-del" aria-label={`Delete ${label}`} disabled={ex.sets.length <= 1} onClick={() => setEx(i, (x) => removeSet(x, k))}>
                        ✕
                      </button>
                    </div>
                    {s.done_at && !s.wu && !showRpe && (
                      <button type="button" className="lg-rpe-tag" onClick={() => setRpeOpen(key)} aria-label={`${label} RPE ${s.rpe}, change`}>
                        RPE {s.rpe}
                        {isPb(ex, s) && <strong className="pb"> · New best</strong>}
                      </button>
                    )}
                    {showRpe && (
                      <div className="lg-rpe" role="group" aria-label={`${label} RPE`}>
                        <span>RPE</span>
                        {RPE_CHOICES.map((r) => (
                          <button
                            key={r}
                            type="button"
                            aria-pressed={s.rpe === r}
                            onClick={() => {
                              setSet(i, k, { rpe: s.rpe === r ? null : r })
                              setRpeOpen(null)
                            }}
                          >
                            {r}
                          </button>
                        ))}
                        {isPb(ex, s) && <strong className="pb">New best</strong>}
                      </div>
                    )}
                  </div>
                )
              })}
              {ex.sets.length < MAX_SETS && (
                <button
                  type="button"
                  className="lg-add"
                  onClick={() => setEx(i, (x) => ({ ...x, sets: [...x.sets, { ...(x.sets.filter((q) => !q.wu).at(-1) ?? { weight: '', reps: String(x.rep_min) }), rpe: null, done_at: null, wu: false }] }))}
                >
                  + SET
                </button>
              )}
            </section>
          )
        })}

        <div className="lg-foot">
          <span className="hint">
            Tap a set number to mark it as a warm-up (W): it keeps its own weight and doesn't count for progress or weekly sets. ✕ deletes a set. RPE is how hard
            the set was: 10 = no more reps, 8 = about 2 more.
          </span>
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
            <button type="button" className="lg-discard" onClick={() => setConfirmDiscard(true)}>
              DISCARD WORKOUT
            </button>
          )}
        </div>
      </div>}
    </main>
  )
}
