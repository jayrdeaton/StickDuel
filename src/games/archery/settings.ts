import { createPlayerSettings, type Seat } from '@tastic/shell'

import type { ArenaChoice, CpuLevel, WindChoice } from './engine/types'

export type AimGuide = 'off' | 'short' | 'long'

export interface Settings {
  arena: ArenaChoice
  wind: WindChoice
  // Rounds it takes to win the match
  target: number
  steps: number
  guide: AimGuide
  cpuDifficulty: CpuLevel
  // A bow is dragged, and there's no other way: the shell keeps one per seat for every game
  controlScheme: Record<Seat, 'drag'>
}

export const DEFAULT_SETTINGS: Settings = { arena: 'mixed', wind: 'breeze', target: 3, steps: 5, guide: 'short', cpuDifficulty: 'normal', controlScheme: { 1: 'drag', 2: 'drag' } }

// Seconds of the flight drawn ahead of the bow. Never the whole way: finding the range is the game.
export const GUIDE_SECONDS: Record<AimGuide, number> = { off: 0, short: 0.07, long: 0.16 }

// Archery's settings, per player (@tastic/shell's createPlayerSettings), under archerySettings and archeryControls.
export const playerSettings = createPlayerSettings<Settings, 'drag'>({ id: 'archery', defaults: DEFAULT_SETTINGS })
