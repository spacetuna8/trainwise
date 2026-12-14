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

export const Today = () => (
  <Placeholder
    title="Today"
    sub="Your plan for the day"
    cards={[
      ['Workout', 'Comes in step 6.'],
      ['Targets', 'Calories and macros come in step 4.'],
      ['Readiness', 'Daily check-in comes in step 7.'],
    ]}
  />
)
export const Train = () => (
  <Placeholder title="Train" sub="Programs and workout log" cards={[['Programs', 'Templates come in step 5.']]} />
)
export const Body = () => (
  <Placeholder title="Body" sub="Measurements and trends" cards={[['Weight trend', 'Comes in step 7.']]} />
)
export const Me = () => (
  <Placeholder title="Me" sub="Profile and goals" cards={[['Profile', 'Onboarding comes in step 3.']]} />
)

