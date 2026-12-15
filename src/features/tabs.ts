import type { ComponentType } from 'react'
import { MeScreen } from './MeScreen'
import { Body, Today, Train } from './screens'

export type TabId = 'today' | 'train' | 'body' | 'me'

export const TABS: { id: TabId; label: string; Screen: ComponentType }[] = [
  { id: 'today', label: 'Today', Screen: Today },
  { id: 'train', label: 'Train', Screen: Train },
  { id: 'body', label: 'Body', Screen: Body },
  { id: 'me', label: 'Me', Screen: MeScreen },
]
