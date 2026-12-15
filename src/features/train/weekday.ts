import { WEEKDAYS } from '../../lib/profile'

export const weekdayName = (n: number | null) => WEEKDAYS.find(([d]) => d === n)?.[1] ?? ''
