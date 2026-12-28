import { createPlayerSettings, type Seat } from '@tastic/shell'

import type { CpuLevel, Pace } from './engine/types'

export interface Settings {
  pace: Pace
  // Passes it takes to win the match
  target: number
  cpuDifficulty: CpuLevel
  // A lance and shield are tapped, and there's no other way: the shell keeps one per seat for every game
  controlScheme: Record<Seat, 'tap'>
}

export const DEFAULT_SETTINGS: Settings = { pace: 'canter', target: 2, cpuDifficulty: 'normal', controlScheme: { 1: 'tap', 2: 'tap' } }

// Joust's settings, per player (@tastic/shell's createPlayerSettings), under joustSettings and joustControls.
export const playerSettings = createPlayerSettings<Settings, 'tap'>({ id: 'joust', defaults: DEFAULT_SETTINGS })
