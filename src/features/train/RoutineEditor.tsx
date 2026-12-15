import { useState } from 'react'
import { CUSTOM_MUSCLES, exerciseBySlug, type CustomMuscle } from '../../lib/exercises'
import { checkDay, clampRest, clampRpe, clampSets, move, newExercise, searchExercises, type EditDay, type EditExercise } from '../../lib/routineEdit'
import { mmss } from '../../lib/today'

/** Full-screen routine editor, laid out like GymTracker's: name, exercise cards with ↑ ↓ ✕, add from the library. */
export function RoutineEditor({
  initial,
  canDelete,
  onSave,
  onDelete,
  onClose,
  onCreate,
}: {
  initial: EditDay
  canDelete: boolean
  onSave: (d: EditDay) => Promise<void>
  onDelete: () => Promise<void>
  onClose: () => void
  onCreate: (input: { name: string; muscle: CustomMuscle; bodyweight: boolean }) => Promise<string>
}) {
  const [creating, setCreating] = useState<{ name: string; muscle: CustomMuscle; bodyweight: boolean } | null>(null)
  const [day, setDay] = useState(initial)
  const [query, setQuery] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const setEx = (i: number, patch: Partial<EditExercise>) => setDay((d) => ({ ...d, exercises: d.exercises.map((e, j) => (j === i ? { ...e, ...patch } : e)) }))
  const add = (slug: string) => {
    setDay((d) => ({ ...d, exercises: [...d.exercises, newExercise(slug)] }))
    setQuery('')
  }
  const picks = searchExercises(query, day.exercises.map((e) => e.exercise_slug), query ? 10 : 8)

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await fn()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setBusy(false)
    }
  }

  function save() {
    const problem = checkDay(day)
    if (problem) return setError(problem)
    void run(() => onSave(day))
  }

  return (
    <div className="editor" role="dialog" aria-modal="true" aria-label={initial.id ? 'Edit routine' : 'New routine'}>
      <div className="ed-top">
        <button type="button" className="ed-cancel" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <span>{initial.id ? 'Edit routine' : 'New routine'}</span>
        <button type="button" className="ed-save" onClick={save} disabled={busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
      <div className="ed-body">
        <input className="ed-name serif" aria-label="Routine name" placeholder="Routine name" value={day.name} maxLength={60} onChange={(e) => setDay({ ...day, name: e.target.value })} />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <span className="kicker ed-count">EXERCISES · {day.exercises.length}</span>
        {day.exercises.length === 0 && <span className="ink3 ed-empty">Add exercises below. Tap a suggestion or type a name.</span>}
        {day.exercises.map((e, i) => {
          const lib = exerciseBySlug(e.exercise_slug)
          const name = lib?.name ?? e.exercise_slug
          return (
            <section key={`${e.exercise_slug}-${i}`} className="ed-ex" aria-label={name}>
              <div className="ed-ex-top">
                <span className="ink3 ed-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="ed-ex-name">{name}</span>
                <button type="button" className="ed-round" aria-label={`Move ${name} up`} onClick={() => setDay({ ...day, exercises: move(day.exercises, i, -1) })}>
                  ↑
                </button>
                <button type="button" className="ed-round" aria-label={`Move ${name} down`} onClick={() => setDay({ ...day, exercises: move(day.exercises, i, 1) })}>
                  ↓
                </button>
                <button type="button" className="ed-round danger" aria-label={`Remove ${name}`} onClick={() => setDay({ ...day, exercises: day.exercises.filter((_, j) => j !== i) })}>
                  ✕
                </button>
              </div>
              <div className="ed-grid">
                <span>Muscle</span>
                <span className="ink">{lib ? `${lib.primary.join(', ')}${lib.needs.length === 0 ? ' · bodyweight' : ''}` : '—'}</span>
                <span>Sets</span>
                <Stepper label="sets" value={String(e.sets)} onDec={() => setEx(i, { sets: clampSets(e.sets - 1) })} onInc={() => setEx(i, { sets: clampSets(e.sets + 1) })} />
                <span>Reps</span>
                <div className="ed-reps">
                  <input aria-label={`${name} minimum reps`} inputMode="numeric" value={e.rep_min || ''} onChange={(ev) => setEx(i, { rep_min: parseInt(ev.target.value) || 0 })} />
                  <span>to</span>
                  <input aria-label={`${name} maximum reps`} inputMode="numeric" value={e.rep_max || ''} onChange={(ev) => setEx(i, { rep_max: parseInt(ev.target.value) || 0 })} />
                </div>
                <span>Rest</span>
                <Stepper label="rest" value={mmss(e.rest_s)} onDec={() => setEx(i, { rest_s: clampRest(e.rest_s - 15) })} onInc={() => setEx(i, { rest_s: clampRest(e.rest_s + 15) })} />
                <span>RPE</span>
                <Stepper label="target RPE" value={String(e.target_rpe)} onDec={() => setEx(i, { target_rpe: clampRpe(e.target_rpe - 0.5) })} onInc={() => setEx(i, { target_rpe: clampRpe(e.target_rpe + 0.5) })} />
              </div>
            </section>
          )
        })}
        <input className="ed-search" aria-label="Find an exercise" placeholder="Add exercise…" value={query} onChange={(e) => setQuery(e.target.value)} enterKeyHint="search" />
        <div className="ed-picks">
          {picks.map((p) => (
            <button key={p.slug} type="button" onClick={() => add(p.slug)}>
              + {p.name}
            </button>
          ))}
          {query.trim() && !creating && (
            <button type="button" className="ed-create" onClick={() => setCreating({ name: query.trim(), muscle: 'Chest', bodyweight: false })}>
              + Create “{query.trim()}”
            </button>
          )}
        </div>
        {creating && (
          <section className="ed-ex ed-new" aria-label="Create your own exercise">
            <span className="kicker">YOUR OWN EXERCISE</span>
            <input className="ed-search" aria-label="New exercise name" value={creating.name} maxLength={60} onChange={(e) => setCreating({ ...creating, name: e.target.value })} />
            <div className="ed-picks" role="group" aria-label="Muscle">
              {CUSTOM_MUSCLES.map((m) => (
                <button key={m} type="button" aria-pressed={creating.muscle === m} onClick={() => setCreating({ ...creating, muscle: m })}>
                  {m}
                </button>
              ))}
            </div>
            <div className="seg2 ed-load" role="group" aria-label="Load type">
              {([['WEIGHTED', false], ['BODYWEIGHT', true]] as const).map(([l, v]) => (
                <button key={l} type="button" aria-pressed={creating.bodyweight === v} onClick={() => setCreating({ ...creating, bodyweight: v })}>
                  {l}
                </button>
              ))}
            </div>
            <div className="row-buttons">
              <button
                type="button"
                className="primary"
                disabled={busy || !creating.name.trim()}
                onClick={async () => {
                  setBusy(true)
                  setError(null)
                  try {
                    add(await onCreate(creating))
                    setCreating(null)
                  } catch (e) {
                    setError(e instanceof Error ? e.message : String(e))
                  }
                  setBusy(false)
                }}
              >
                Create and add
              </button>
              <button type="button" className="link" onClick={() => setCreating(null)}>
                Cancel
              </button>
            </div>
          </section>
        )}
        {canDelete &&
          (confirmDelete ? (
            <div className="row-buttons">
              <button type="button" className="secondary danger" disabled={busy} onClick={() => void run(onDelete)}>
                Yes, delete {initial.name}
              </button>
              <button type="button" className="link" onClick={() => setConfirmDelete(false)}>
                Keep it
              </button>
            </div>
          ) : (
            <button type="button" className="ed-delete" onClick={() => setConfirmDelete(true)}>
              Delete routine
            </button>
          ))}
        {canDelete && <span className="ink3 ed-empty">Past workouts stay in your history.</span>}
      </div>
    </div>
  )
}

function Stepper({ label, value, onDec, onInc }: { label: string; value: string; onDec: () => void; onInc: () => void }) {
  return (
    <div className="ed-step">
      <button type="button" aria-label={`Less ${label}`} onClick={onDec}>
        −
      </button>
      <span className="serif">{value}</span>
      <button type="button" aria-label={`More ${label}`} onClick={onInc}>
        +
      </button>
    </div>
  )
}
