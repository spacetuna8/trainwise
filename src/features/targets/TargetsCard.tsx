import type { Targets } from '../../lib/targets'

/** Today's targets: calories plus the three macros, shown as grams and share of calories. */
export function TargetsCard({ targets }: { targets: Targets | null }) {
  if (!targets)
    return (
      <section className="card">
        <h2>Targets</h2>
        <p>Finish your profile to get calorie and macro targets.</p>
      </section>
    )
  const macros: [string, number, number][] = [
    ['Protein', targets.protein_g, 4],
    ['Carbs', targets.carbs_g, 4],
    ['Fat', targets.fat_g, 9],
  ]
  return (
    <section className="card targets" aria-label="Daily targets">
      <h2>Daily targets</h2>
      <p className="big">
        {targets.calories.toLocaleString('en')} <span>kcal</span>
      </p>
      <ul className="macros">
        {macros.map(([name, g, kcal]) => (
          <li key={name}>
            <div className="macro-head">
              <span>{name}</span>
              <strong>{g} g</strong>
            </div>
            <div className="bar" aria-hidden="true">
              <span style={{ width: `${Math.round(((g * kcal) / targets.calories) * 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <p className="extras">
        Water {(targets.water_ml / 1000).toFixed(1)} l · Fibre {targets.fibre_g} g · Sleep {targets.sleep_h} h ·{' '}
        {targets.sessions_per_week} sessions a week
      </p>
    </section>
  )
}
