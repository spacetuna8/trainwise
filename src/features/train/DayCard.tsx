import { exerciseName } from '../../lib/programs'
import { weekdayName } from './weekday'

export type DayLike = {
  name: string
  weekday: number | null
  minutes?: number
  exercises: { exercise_slug: string; sets: number; rep_min: number; rep_max: number; target_rpe: number }[]
}

export function DayCard({ day, index, highlight, onStart, startLabel = 'Start workout', busy }: { day: DayLike; index: number; highlight?: boolean; onStart?: () => void; startLabel?: string; busy?: boolean }) {
  const when = day.weekday == null ? `Day ${index + 1}` : weekdayName(day.weekday)
  return (
    <section className={`card day${highlight ? ' today' : ''}`} aria-label={`${when} ${day.name}`}>
      <h2>
        {when} · {day.name}
        {day.minutes ? <span className="mins"> ~{day.minutes} min</span> : null}
      </h2>
      <ol className="exlist">
        {day.exercises.map((e) => (
          <li key={e.exercise_slug}>
            <span>{exerciseName(e.exercise_slug)}</span>
            <span className="rx">
              {e.sets} × {e.rep_min}–{e.rep_max} @ RPE {e.target_rpe}
            </span>
          </li>
        ))}
      </ol>
      {onStart && (
        <button type="button" className={highlight ? 'primary start' : 'secondary start'} onClick={onStart} disabled={busy}>
          {startLabel}
        </button>
      )}
    </section>
  )
}
