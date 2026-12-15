import { exerciseName } from '../../lib/programs'
import { useProfile } from '../profile/context'
import { useState } from 'react'
import { weekdayName } from './weekday'

/** Today's planned session from the active program, or the next one if today is a rest day. */
export function TodayWorkoutCard({ now }: { now?: Date }) {
  const { program } = useProfile()
  const [today] = useState(() => (now ?? new Date()).getDay())
  if (!program)
    return (
      <section className="card">
        <h2>Workout</h2>
        <p>Open Train to start your program.</p>
      </section>
    )
  const day = program.days.find((d) => d.weekday === today)
  if (day)
    return (
      <section className="card" aria-label="Today's workout">
        <h2>Today · {day.name}</h2>
        <p className="ink">{day.exercises.map((e) => exerciseName(e.exercise_slug)).join(' · ')}</p>
        <p className="note">Logging comes in step 6.</p>
      </section>
    )
  const dist = (w: number | null) => (w == null ? 99 : (w - today + 7) % 7 || 7)
  const next = [...program.days].sort((a, b) => dist(a.weekday) - dist(b.weekday))[0]
  return (
    <section className="card" aria-label="Today's workout">
      <h2>Rest day</h2>
      <p>
        Next: {next.name} on {weekdayName(next.weekday)}.
      </p>
    </section>
  )
}
