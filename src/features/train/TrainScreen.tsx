import { useMemo, useState } from 'react'
import { buildProgram } from '../../lib/programs'
import { useProfile } from '../profile/context'
import { DayCard } from './DayCard'

export function TrainScreen() {
  const { profile: p, program, startProgram } = useProfile()
  const [previewing, setPreviewing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const plan = useMemo(() => {
    if (!p?.experience || !p.session_minutes || p.training_weekdays.length === 0) return null
    return buildProgram({ trainingWeekdays: p.training_weekdays, equipment: p.equipment, experience: p.experience, sessionMinutes: p.session_minutes })
  }, [p])

  const [today] = useState(() => new Date().getDay())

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

  if (!plan && !program)
    return (
      <>
        <h1>Train</h1>
        <p className="sub">Finish your profile to get a program.</p>
      </>
    )

  if (!program || previewing)
    return (
      <>
        <h1>{program ? 'New program' : 'Your program'}</h1>
        <p className="sub">{plan!.name}, built from your days, equipment and experience.</p>
        {plan!.days.map((d) => (
          <DayCard key={d.position} day={d} />
        ))}
        {plan!.notes.map((n) => (
          <p key={n} className="note">
            {n}
          </p>
        ))}
        <p className="note">RPE is effort from 1 to 10: RPE 8 means you could have done about 2 more reps.</p>
        <div className="form">
          <button className="primary" type="button" onClick={() => void start()} disabled={busy}>
            {busy ? 'Saving…' : program ? 'Replace my program' : 'Start this program'}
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
      </p>
      {program.days.map((d) => (
        <DayCard key={d.id} day={d} highlight={d.weekday === today} />
      ))}
      <div className="form">
        <button className="secondary" type="button" onClick={() => setPreviewing(true)}>
          Rebuild from my profile
        </button>
      </div>
    </>
  )
}
