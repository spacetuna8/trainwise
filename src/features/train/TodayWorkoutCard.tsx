import { useState } from 'react'
import { exerciseName, mondayFirst } from '../../lib/programs'
import { useProfile } from '../profile/context'
import { weekdayName } from './weekday'

/** Today's planned session, or the next one on a rest day. */
export function TodayWorkoutCard({ now }: { now?: Date }) {
  const { program, profile } = useProfile()
  const [today] = useState(() => (now ?? new Date()).getDay())
  if (!program)
    return (
      <section className="card">
        <h2>Workout</h2>
        <p>Open Train to start your program.</p>
      </section>
    )

  const dist = (w: number | null) => (w == null ? 99 : (w - today + 7) % 7 || 7)

  if (program.schedule === 'rotation') {
    // Until logging exists (step 6) the rotation starts at day 1; then it continues after your last session.
    const next = program.days[0]
    const trainingDays = profile?.training_weekdays ?? []
    if (trainingDays.includes(today))
      return (
        <section className="card" aria-label="Today's workout">
          <h2>Today · {next.name}</h2>
          <p className="ink">{next.exercises.map((e) => exerciseName(e.exercise_slug)).join(' · ')}</p>
          <p className="note">Next in your rotation. Logging comes in step 6.</p>
        </section>
      )
    const nextDay = mondayFirst(trainingDays).sort((a, b) => dist(a) - dist(b))[0]
    return (
      <section className="card" aria-label="Today's workout">
        <h2>Rest day</h2>
        <p>
          Next: {next.name}
          {nextDay != null ? ` on ${weekdayName(nextDay)}` : ''}.
        </p>
      </section>
    )
  }

  const day = program.days.find((d) => d.weekday === today)
  if (day)
    return (
      <section className="card" aria-label="Today's workout">
        <h2>Today · {day.name}</h2>
        <p className="ink">{day.exercises.map((e) => exerciseName(e.exercise_slug)).join(' · ')}</p>
        <p className="note">Logging comes in step 6.</p>
      </section>
    )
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
