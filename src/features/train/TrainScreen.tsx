import { useMemo, useState } from 'react'
import { PROGRAM_OPTIONS } from '../../lib/programs'
import { useProfile } from '../profile/context'
import { DayCard } from './DayCard'

export function TrainScreen() {
  const { profile: p, program, startProgram } = useProfile()
  const [previewing, setPreviewing] = useState(false)
  const [choice, setChoice] = useState(PROGRAM_OPTIONS[0].key)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [today] = useState(() => new Date().getDay())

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
        <h1>Train</h1>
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

  return (
    <>
      <h1>Train</h1>
      <p className="sub">
        {program.name} · since {new Date(program.started_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
        {program.schedule === 'rotation' ? ' · in rotation' : ''}
      </p>
      {program.days.map((d, i) => (
        <DayCard key={d.id} day={d} index={i} highlight={program.schedule === 'weekly' && d.weekday === today} />
      ))}
      <div className="form">
        <button className="secondary" type="button" onClick={() => setPreviewing(true)}>
          Change program
        </button>
      </div>
    </>
  )
}
