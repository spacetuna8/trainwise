// All data is stored metric. These helpers convert only for display and input.

export type UnitPref = 'metric' | 'imperial'

const LB_PER_KG = 2.2046226218
const IN_PER_CM = 1 / 2.54

export const kgToLb = (kg: number) => kg * LB_PER_KG
export const lbToKg = (lb: number) => lb / LB_PER_KG
export const cmToIn = (cm: number) => cm * IN_PER_CM
export const inToCm = (inches: number) => inches * 2.54

/** Rounds to the nearest step, e.g. a 2.5 kg plate increment. */
export function roundTo(value: number, step: number): number {
  if (step <= 0) throw new Error('step must be positive')
  return Math.round(value / step) * step
}

/** Formats a stored kg value in the user's unit, with at most one decimal. */
export function formatWeight(kg: number, pref: UnitPref): string {
  const v = pref === 'metric' ? kg : kgToLb(kg)
  const n = Math.round(v * 10) / 10
  return `${n} ${pref === 'metric' ? 'kg' : 'lb'}`
}
