import { nextDayIndex } from '../../lib/workout'
import type { ActiveProgram } from './api'
import type { RecentSession } from './workoutApi'

/** Index of the day to train next: the next in the rotation, or today's (else the nearest upcoming) weekday. */
export function nextDay(program: ActiveProgram, recent: RecentSession[], weekday: number): number {
  if (program.days.length === 0) return 0
  if (program.schedule === 'rotation')
    return nextDayIndex(program.days.length, program.id, recent, program.days.map((d) => d.id))
  const dist = (w: number | null) => (w == null ? 99 : (w - weekday + 7) % 7)
  return program.days.reduce((best, d, i) => (dist(d.weekday) < dist(program.days[best].weekday) ? i : best), 0)
}

/** "PUSH", "SHOULDERS": first word of a day name, for chips and labels. */
export const tagOf = (name: string) => name.split(/\s+/)[0].toUpperCase().slice(0, 10)
