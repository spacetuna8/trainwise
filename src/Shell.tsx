import { useState } from 'react'
import { TABS, type TabId } from './features/tabs'
import { Logger } from './features/train/Logger'
import { useWorkout } from './features/train/workoutContext'

/** Signed-in app: screen plus bottom tab bar. */
export function Shell() {
  const [tab, setTab] = useState<TabId>('today')
  const Screen = TABS.find((t) => t.id === tab)!.Screen
  const { draft, saved } = useWorkout()

  // While a workout is open (or just saved) the logger takes the whole screen.
  if (draft || saved)
    return (
      <div className="app">
        <Logger />
      </div>
    )

  return (
    <div className="app">
      <main className="screen">
        <Screen />
      </main>
      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-current={t.id === tab ? 'page' : undefined} onClick={() => setTab(t.id)}>
            <span className="dot" aria-hidden="true" />
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
