import { useState } from 'react'
import { exerciseName, mondayFirst } from '../../lib/programs'
import { nextDayIndex } from '../../lib/workout'
import { useProfile } from '../profile/context'
import { toPlannedDay, type ProgramDay } from './api'
import { weekdayName } from './weekday'
import { useWorkout } from './workoutContext'

/** Today's planned session with a start button, or the next one on a rest day. */
export function TodayWorkoutCard({ now }: { now?: Date }) {
  const { program, profile, recentSessions } = useProfile()
  const { start, status } = useWorkout()
  const [today] = useState(() => (now ?? new Date()).getDay())
  if (!program)
    return (
      <section className="card">
        <h2>Workout</h2>
        <p>Open Train to start your program.</p>
      </section>
    )

  const dist = (w: number | null) => (w == null ? 99 : (w - today + 7) % 7 || 7)
  const trainToday = (day: ProgramDay, note: string) => (
    <section className="card" aria-label="Today's workout">
      <h2>Today · {day.name}</h2>
      <p className="ink">{day.exercises.map((e) => exerciseName(e.exercise_slug)).join(' · ')}</p>
      <p className="note">{note}</p>
      <div className="form">
        <button className="primary" type="button" disabled={status === 'starting'} onClick={() => void start(toPlannedDay(day))}>
          {status === 'starting' ? 'Getting ready…' : `Start ${day.name}`}
        </button>
      </div>
    </section>
  )

  if (program.schedule === 'rotation') {
    // The rotation continues after the last day you logged in this program.
    const next = program.days[nextDayIndex(program.days.length, program.id, recentSessions)] ?? program.days[0]
    const trainingDays = profile?.training_weekdays ?? []
    if (trainingDays.includes(today)) return trainToday(next, 'Next in your rotation.')
    const nextDay = mondayFirst(trainingDays).sort((a, b) => dist(a) - dist(b))[0]
    return (
      <section className="card" aria-label="Today's workout">
        <h2>Rest day</h2>
        <p>
          Next: {next.name}
          {nextDay != null ? ` on ${weekdayName(nextDay)}` : ''}. You can still train from the Train tab.
        </p>
      </section>
    )
  }

  const day = program.days.find((d) => d.weekday === today)
  if (day) return trainToday(day, 'On your plan for today.')
  const next = [...program.days].sort((a, b) => dist(a.weekday) - dist(b.weekday))[0]
  return (
    <section className="card" aria-label="Today's workout">
      <h2>Rest day</h2>
      <p>
        Next: {next.name} on {weekdayName(next.weekday)}. You can still train from the Train tab.
      </p>
    </section>
  )
}
