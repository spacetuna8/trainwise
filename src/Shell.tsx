import { useState } from 'react'
import { dayKey, shortDate } from './lib/today'
import { MeScreen } from './features/MeScreen'
import { useProfile } from './features/profile/context'
import { Body } from './features/screens'
import { TABS, type TabId } from './features/tabs'
import { TodayScreen } from './features/TodayScreen'
import { Logger } from './features/train/Logger'
import { TrainScreen } from './features/train/TrainScreen'
import { useWorkout } from './features/train/workoutContext'

/** Signed-in app: top bar, screen and bottom tab bar, laid out like GymTracker. */
export function Shell() {
  const [tab, setTab] = useState<TabId>('today')
  const [now] = useState(() => new Date())
  // The workout in progress can be put aside to look at Today; it comes back with Resume.
  const [hiddenId, setHiddenId] = useState<string | null>(null)
  const { draft, saved } = useWorkout()
  const { profile, training } = useProfile()

  // While a workout is open (or just saved) the logger takes the whole screen.
  if (saved || (draft && (draft.id !== hiddenId || draft.finished_at)))
    return (
      <div className="app">
        <Logger onHide={draft ? () => setHiddenId(draft.id) : undefined} />
      </div>
    )

  const name = (profile?.display_name ?? '').trim()
  const initials = name ? name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() : 'ME'
  const today = dayKey(now, profile?.time_zone || 'Europe/Zurich')
  const flush = tab === 'today'

  return (
    <div className="app">
      <header className="topbar">
        <span>
          SESSION {String(training.sessionStarts.length + 1).padStart(3, '0')} · {shortDate(today)}
        </span>
        <button type="button" className="initials" aria-label="Profile and settings" onClick={() => setTab('me')}>
          {initials}
        </button>
      </header>
      <main className={flush ? 'screen flush' : 'screen'}>
        {tab === 'today' && <TodayScreen onOpenRoutines={() => setTab('routines')} onResume={() => setHiddenId(null)} />}
        {tab === 'routines' && <TrainScreen />}
        {tab === 'body' && <Body />}
        {tab === 'me' && <MeScreen />}
      </main>
      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-current={t.id === tab ? 'page' : undefined} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
