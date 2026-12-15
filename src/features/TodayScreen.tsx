import { useMemo, useRef, useState } from 'react'
import { weighInDue, agoLabel, dayKey, lastFourWeeks, previewRows, setsPerMuscle, weekStreak } from '../lib/today'
import { parseWeight } from '../lib/workout'
import { useProfile } from './profile/context'
import { TargetsCard } from './targets/TargetsCard'
import { toPlannedDay } from './train/api'
import { nextDay, tagOf } from './train/nextDay'
import { useWorkout } from './train/workoutContext'

const SNOOZE_KEY = 'trainwise-weigh-snooze'
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Today, laid out like GymTracker: next session, week goal, last 4 weeks, bodyweight, sets per muscle. */
export function TodayScreen({ onOpenRoutines, onResume }: { onOpenRoutines: () => void; onResume: () => void }) {
  const { profile, program, recentSessions, training, targets, logWeight } = useProfile()
  const { start, status, draft } = useWorkout()
  const tz = profile?.time_zone || 'Europe/Zurich'
  const [now] = useState(() => new Date())
  const today = dayKey(now, tz)
  const weekday = now.getDay()

  const sessionDays = useMemo(() => training.sessionStarts.map((s) => dayKey(s, tz)), [training.sessionStarts, tz])
  const goal = targets?.sessions_per_week || 3
  const week = weekStreak(sessionDays, goal, today)
  const heat = lastFourWeeks(sessionDays, today)
  const muscles = setsPerMuscle(training.weekSets)

  const idx = program ? nextDay(program, recentSessions, weekday) : 0
  const next = program?.days[idx]
  const rows = useMemo(() => (next ? previewRows(next.exercises, training.history) : []), [next, training.history])
  const lastOf = (dayId: string) => {
    const s = recentSessions.find((x) => x.program_day_id === dayId)
    return s ? dayKey(s.started_at, tz) : null
  }
  const restDay = program?.schedule === 'rotation' && !(profile?.training_weekdays ?? []).includes(weekday)
  const kicker = program?.schedule === 'weekly' ? (next?.weekday === weekday ? 'TODAY' : 'NEXT UP') : restDay ? 'NEXT IN ROTATION · REST DAY' : 'NEXT IN ROTATION'

  const lastWeigh = training.weights.at(-1)
  const lastWeighDay = lastWeigh ? dayKey(lastWeigh.measured_at, tz) : null
  const [snoozed, setSnoozed] = useState(() => localStorage.getItem(SNOOZE_KEY) === today)
  const bwInput = useRef<HTMLInputElement>(null)
  const showWeigh = !snoozed && weighInDue(lastWeighDay, today)

  return (
    <>
      <h1 className="sr-only">Today</h1>
      {showWeigh && (
        <section className="reminder" aria-label="Reminder">
          <span className="rdot" aria-hidden="true" />
          <div className="stack">
            <span className="r-title">Weekly weigh-in</span>
            <span className="r-sub">{lastWeigh ? `Last ${agoLabel(lastWeighDay, today).toLowerCase()} · ${lastWeigh.weight_kg} kg` : 'No weigh-ins yet'}</span>
          </div>
          <button type="button" className="r-cta" onClick={() => bwInput.current?.focus()}>
            Log
          </button>
          <button
            type="button"
            className="r-later"
            onClick={() => {
              localStorage.setItem(SNOOZE_KEY, today)
              setSnoozed(true)
            }}
          >
            Later
          </button>
        </section>
      )}
      {draft && (
        <section className="block hero active" aria-label="Workout in progress">
          <span className="kicker accent">● IN PROGRESS</span>
          <h2 className="serif xl">{draft.day_name}</h2>
          <span className="kicker">
            STARTED {new Date(draft.started_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz })} ·{' '}
            {draft.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done_at).length, 0)}/{draft.exercises.reduce((n, e) => n + e.sets.length, 0)} SETS
          </span>
          <button type="button" className="cta" onClick={onResume}>
            <span>Resume session</span>
            <span aria-hidden="true">▸</span>
          </button>
        </section>
      )}
      {!draft && <section className="block hero" aria-label="Next workout">
        {next ? (
          <>
            <div className="spread">
              <span className="kicker accent">{kicker}</span>
              <span className="kicker">
                {tagOf(next.name)} · LAST {agoLabel(lastOf(next.id), today)}
              </span>
            </div>
            <h2 className="serif xl">{next.name}</h2>
            <div className="rows3">
              {rows.map((r) => (
                <div key={r.slug} className="row">
                  <span>{r.name}</span>
                  <span className="ink2">{r.scheme}</span>
                  <span className={r.up ? 'accent num' : 'num'}>{r.weight}</span>
                </div>
              ))}
            </div>
            <button type="button" className="cta" disabled={status === 'starting'} onClick={() => void start(toPlannedDay(next))}>
              <span>{status === 'starting' ? 'Getting ready…' : 'Start session'}</span>
              <span aria-hidden="true">▸</span>
            </button>
            {program!.days.length > 1 && (
              <div className="or-start">
                <span className="kicker ink3">OR START</span>
                {program!.days
                  .filter((d) => d.id !== next.id)
                  .slice(0, 3)
                  .map((d) => (
                    <button key={d.id} type="button" className="chip" aria-label={`Start ${d.name}`} disabled={status === 'starting'} onClick={() => void start(toPlannedDay(d))}>
                      {tagOf(d.name)}
                    </button>
                  ))}
              </div>
            )}
          </>
        ) : (
          <>
            <span className="kicker accent">NEXT IN ROTATION</span>
            <h2 className="serif xl">No routines yet</h2>
            <button type="button" className="cta" onClick={onOpenRoutines}>
              <span>Pick a program</span>
              <span aria-hidden="true">▸</span>
            </button>
          </>
        )}
      </section>}

      <section className="block week" aria-label="This week">
        <div className="stack">
          <span className="kicker">
            THIS WEEK · {week.thisWeek} OF {goal}
          </span>
          <div className="dots" aria-hidden="true">
            {Array.from({ length: Math.max(goal, week.thisWeek) }, (_, i) => (
              <span key={i} className={i < week.thisWeek ? 'on' : ''} />
            ))}
          </div>
        </div>
        <div className="streak">
          <span className="serif xl">{week.streak}</span>
          <span className="kicker">WEEK STREAK</span>
        </div>
      </section>

      <div className="split">
        <section className="cell" aria-label="Last 4 weeks">
          <span className="kicker">LAST 4 WEEKS</span>
          <div className="heat-head" aria-hidden="true">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div className="heat" aria-hidden="true">
            {heat.map((c) => (
              <span key={c.day} className={[c.trained && 'on', c.today && 'now', c.future && 'future'].filter(Boolean).join(' ')} />
            ))}
          </div>
          <span className="kicker ink">{plural(heat.filter((c) => c.trained).length, 'TRAINING DAY', 'TRAINING DAYS')}</span>
        </section>
        <Bodyweight weights={training.weights} onLog={logWeight} inputRef={bwInput} />
      </div>

      <section className="block muscles" aria-label="Sets per muscle">
        <div className="spread">
          <span className="kicker">SETS · LAST 7 DAYS / TARGET</span>
          <span className="kicker ink3">■ = 1 SET</span>
        </div>
        {muscles.map((m) => (
          <div key={m.muscle} className="mrow">
            <span>{m.muscle}</span>
            <div className="blocks" aria-hidden="true">
              {Array.from({ length: Math.max(m.sets, m.target) }, (_, i) => (
                <span key={i} className={i < m.sets ? (i < m.target ? 'on' : 'over') : ''} />
              ))}
            </div>
            <span className={m.sets >= m.target ? 'kicker accent' : 'kicker'}>
              {m.sets}/{m.target}
            </span>
          </div>
        ))}
      </section>

      <div className="pad">
        <TargetsCard targets={targets} />
      </div>
    </>
  )
}

function Bodyweight({ weights, onLog, inputRef }: { weights: { weight_kg: number }[]; onLog: (kg: number) => Promise<void>; inputRef: React.Ref<HTMLInputElement> }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const vals = weights.map((w) => w.weight_kg)
  const lo = Math.min(...vals)
  const range = Math.max(...vals) - lo || 1
  const pts = vals.map((v, i) => `${(vals.length === 1 ? 50 : (i / (vals.length - 1)) * 100).toFixed(1)},${(26 - ((v - lo) / range) * 22).toFixed(1)}`).join(' ')

  async function log() {
    const kg = parseWeight(value)
    if (kg == null || kg < 30 || kg > 300) return setError('Enter a weight between 30 and 300 kg')
    setBusy(true)
    setError(null)
    try {
      await onLog(kg)
      setValue('')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
    setBusy(false)
  }

  return (
    <section className="cell" aria-label="Bodyweight">
      <span className="kicker">BODYWEIGHT</span>
      <span className="serif l">{vals.length ? vals.at(-1) : '—'}</span>
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="spark" aria-hidden="true">
        {vals.length > 0 && <polyline points={pts} fill="none" vectorEffect="non-scaling-stroke" />}
      </svg>
      <div className="bw-log">
        <input
          ref={inputRef}
          aria-label="Bodyweight in kg"
          inputMode="decimal"
          autoComplete="off"
          enterKeyHint="done"
          placeholder="kg"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void log()}
        />
        <button type="button" aria-label="Log bodyweight" disabled={busy} onClick={() => void log()}>
          LOG
        </button>
      </div>
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </section>
  )
}
