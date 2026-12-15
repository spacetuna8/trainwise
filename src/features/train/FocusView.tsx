import { useState } from 'react'
import { exerciseBySlug } from '../../lib/exercises'
import { exerciseName } from '../../lib/programs'
import { mmss } from '../../lib/today'
import { cascadeWeight, prevLabel, RPE_CHOICES, toggleWarmup, type Draft, type DraftExercise, type DraftSet } from '../../lib/workout'

const STEP = 2.5
const fmt = (n: number) => String(Math.round(n * 100) / 100)

/** One set at a time, big − / + buttons: the GymTracker "Focus" view of the logger. */
export function FocusView({
  draft: d,
  setEx,
  setSet,
  toggleDone,
  finish,
}: {
  draft: Draft
  setEx: (i: number, fn: (ex: DraftExercise) => DraftExercise) => void
  setSet: (i: number, k: number, patch: Partial<DraftSet>) => void
  toggleDone: (i: number, k: number) => void
  finish: () => void
}) {
  const [pick, setPick] = useState<number | null>(null)
  const firstOpen = d.exercises.findIndex((e) => e.sets.some((s) => !s.done_at))
  const allDone = firstOpen < 0
  const fx = pick != null ? Math.min(pick, d.exercises.length - 1) : allDone ? d.exercises.length - 1 : firstOpen
  const ex = d.exercises[fx]
  const open = ex.sets.findIndex((s) => !s.done_at)
  const exDone = open < 0
  const k = exDone ? ex.sets.length - 1 : open
  const s = ex.sets[k]
  const name = exerciseName(ex.exercise_slug)
  const bw = (exerciseBySlug(ex.exercise_slug)?.needs.length ?? 1) === 0
  const w = parseFloat(s.weight) || 0
  const setNo = ex.sets.slice(0, k + 1).filter((x) => !x.wu).length
  const lastDone = [...ex.sets.keys()].filter((j) => ex.sets[j].done_at && !ex.sets[j].wu).at(-1)

  const changeW = (delta: number) => {
    const next = fmt(Math.max(0, w + delta))
    setSet(fx, k, { weight: next })
    setEx(fx, (x) => cascadeWeight(x, k, s.weight, next))
  }
  const changeR = (delta: number) => setSet(fx, k, { reps: String(Math.max(0, (parseInt(s.reps) || 0) + delta)) })

  function action() {
    if (allDone) return finish()
    if (exDone) return setPick(null)
    toggleDone(fx, k)
    if (k === ex.sets.length - 1) setPick(null)
  }

  return (
    <div className="fv">
      <div className="fv-dots">
        {d.exercises.map((x, i) => (
          <button key={i} type="button" aria-label={`Exercise ${i + 1}: ${exerciseName(x.exercise_slug)}`} onClick={() => setPick(i)}>
            <span className={i === fx ? 'cur' : x.sets.every((q) => q.done_at) ? 'done' : ''} />
          </button>
        ))}
      </div>
      <div className="stack fv-title">
        <span className="kicker accent">
          EXERCISE {fx + 1}/{d.exercises.length} · {exDone ? 'DONE' : s.wu ? 'WARM-UP' : `SET ${setNo}/${ex.sets.filter((x) => !x.wu).length}`}
        </span>
        <h2 className="serif xl">{name}</h2>
        <span className="kicker">
          {ex.rep_min}–{ex.rep_max} REPS · REST {mmss(ex.rest_s)} · RPE {ex.target_rpe} TARGET
        </span>
      </div>
      <div className="fv-info">
        <span className="ink2">PREV {ex.sets.map((_, j) => prevLabel(ex, j)).filter((p) => p !== '—').join('  ') || '—'}</span>
        {ex.suggestion && <span className="lg-sug">{ex.suggestion.reason}</span>}
      </div>
      {!exDone && (
        <button type="button" className={s.wu ? 'fv-wu on' : 'fv-wu'} aria-pressed={Boolean(s.wu)} onClick={() => setEx(fx, (x) => toggleWarmup(x, k))}>
          {s.wu ? 'W · WARM-UP SET' : 'MARK AS WARM-UP'}
        </button>
      )}
      <div className="fv-box">
        <button type="button" aria-label="Less weight" onClick={() => changeW(-STEP)}>
          −
        </button>
        <div className="fv-val">
          <span className="serif">{bw && w === 0 ? 'BW' : s.weight === '' ? '—' : s.weight}</span>
          <span className="kicker ink3">{bw ? 'ADDED KG' : 'KG'}</span>
        </div>
        <button type="button" aria-label="More weight" onClick={() => changeW(STEP)}>
          +
        </button>
      </div>
      <div className="fv-box">
        <button type="button" aria-label="Fewer reps" onClick={() => changeR(-1)}>
          −
        </button>
        <div className="fv-val">
          <span className="serif">{s.reps || '0'}</span>
          <span className="kicker ink3">REPS</span>
        </div>
        <button type="button" aria-label="More reps" onClick={() => changeR(1)}>
          +
        </button>
      </div>
      <button type="button" className="cta big" onClick={action}>
        <span>{allDone ? 'Finish session' : exDone ? 'Next exercise' : `Log ${s.wu ? 'warm-up' : `set ${setNo}`}`}</span>
        <span aria-hidden="true">▸</span>
      </button>
      <div className="fv-logged">
        {ex.sets
          .filter((q) => q.done_at)
          .map((q, j) => (
            <span key={j}>
              ✓ {q.wu ? 'W ' : ''}
              {q.weight || 'BW'}×{q.reps}
              {q.rpe != null ? ` @${q.rpe}` : ''}
            </span>
          ))}
      </div>
      {lastDone != null && ex.sets[lastDone].rpe == null && (
        <div className="lg-rpe fv-rpe" role="group" aria-label={`${name} last set RPE`}>
          <span>RPE</span>
          {RPE_CHOICES.map((r) => (
            <button key={r} type="button" onClick={() => setSet(fx, lastDone, { rpe: r })}>
              {r}
            </button>
          ))}
        </div>
      )}
      <div className="spread fv-nav">
        <button type="button" onClick={() => setPick(Math.max(0, fx - 1))}>
          ‹ PREV
        </button>
        <button type="button" onClick={() => setPick(Math.min(d.exercises.length - 1, fx + 1))}>
          NEXT EXERCISE ›
        </button>
      </div>
    </div>
  )
}
