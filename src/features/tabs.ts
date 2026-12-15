export type TabId = 'today' | 'routines' | 'body' | 'me'

export const TABS: { id: TabId; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'routines', label: 'Routines' },
  { id: 'body', label: 'Body' },
  { id: 'me', label: 'Me' },
]
