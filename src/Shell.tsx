import { useState } from 'react'
import { TABS, type TabId } from './features/tabs'

/** Signed-in app: screen plus bottom tab bar. */
export function Shell() {
  const [tab, setTab] = useState<TabId>('today')
  const Screen = TABS.find((t) => t.id === tab)!.Screen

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
