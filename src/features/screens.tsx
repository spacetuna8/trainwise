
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

export const Body = () => (
  <Placeholder title="Body" sub="Measurements and trends" cards={[['Weight trend', 'Comes in step 7.']]} />
)
