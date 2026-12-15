import { useProfile } from './profile/context'
import { TargetsCard } from './targets/TargetsCard'

function Placeholder({ title, sub, cards }: { title: string; sub: string; cards: [string, string][] }) {
  return (
    <>
      <h1>{title}</h1>
      <p className="sub">{sub}</p>
      {cards.map(([h, p]) => (
        <section className="card" key={h}>
          <h2>{h}</h2>
          <p>{p}</p>
        </section>
      ))}
    </>
  )
}

export function Today() {
  const { targets } = useProfile()
  return (
    <>
      <h1>Today</h1>
      <p className="sub">Your plan for the day</p>
      <TargetsCard targets={targets} />
      <section className="card">
        <h2>Workout</h2>
        <p>Comes in step 6.</p>
      </section>
      <section className="card">
        <h2>Readiness</h2>
        <p>Daily check-in comes in step 7.</p>
      </section>
    </>
  )
}
export const Train = () => (
  <Placeholder title="Train" sub="Programs and workout log" cards={[['Programs', 'Templates come in step 5.']]} />
)
export const Body = () => (
  <Placeholder title="Body" sub="Measurements and trends" cards={[['Weight trend', 'Comes in step 7.']]} />
)
