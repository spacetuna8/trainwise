import type { TargetBreakdown } from '../../lib/targets'

const kcal = (n: number) => `${n > 0 ? '+' : ''}${n.toLocaleString('en')} kcal`

/** Plain-language explanation of each step from BMR to the final calorie target. */
export function HowCalculated({ b }: { b: TargetBreakdown }) {
  return (
    <section className="card">
      <h2>How your targets are worked out</h2>
      <dl className="summary">
        <dt>Body at rest</dt>
        <dd>{b.bmr.toLocaleString('en')} kcal (Mifflin-St Jeor, age {b.age})</dd>
        <dt>Daily life</dt>
        <dd>{kcal(b.dailyLifeKcal - b.bmr)}</dd>
        <dt>Training</dt>
        <dd>{kcal(b.trainingKcal)} a day on average</dd>
        <dt>Maintenance</dt>
        <dd>about {b.tdee.toLocaleString('en')} kcal</dd>
        <dt>Your goal</dt>
        <dd>{b.adjustment === 0 ? 'no change' : kcal(b.adjustment)}</dd>
      </dl>
      <p className="note">{b.reason} These are starting estimates; they get adjusted from your real weight trend.</p>
    </section>
  )
}
