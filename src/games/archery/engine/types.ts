import type { Seat } from '@tastic/shell'

// World units, y down with the base ground at 0, so everything standing up has a negative y. An archer is about 100 tall.
export interface Vec {
  x: number
  y: number
}

export type Zone = 'head' | 'torso' | 'arm' | 'leg'
export type Outcome = Zone | 'pin' | 'ground' | 'wall' | 'out'
export type ArenaKind = 'field' | 'wall' | 'hill' | 'cliff'
export type ArenaChoice = ArenaKind | 'mixed'
export type WindChoice = 'none' | 'breeze' | 'gale'
export type { CpuLevel } from '../../shared/duelStats'

export interface Arena {
  kind: ArenaKind
  // The wall's or hill's height, or how much higher one cliff is
  height: number
  // The cliff's high side
  high: 1 | -1
}

export interface Archer {
  seat: Seat
  x: number
  facing: 1 | -1
  ducking: boolean
  legHits: number
  armHit: boolean
  pinned: boolean
  alive: boolean
}

export interface Aim {
  // Radians above the horizontal, toward the way the archer faces
  angle: number
  // 0 to 1, how far the string is drawn
  power: number
}

export interface Shot {
  seat: Seat
  aim: Aim
  origin: Vec
  velocity: Vec
  wind: number
  // Seconds from the string to where it stopped
  duration: number
  end: Vec
  // The arrow's angle on screen where it stopped, in radians
  endAngle: number
  outcome: Outcome
}

export interface StuckArrow extends Vec {
  angle: number
  seat: Seat
  // In an archer rather than the scenery, as offsets from their feet, so it moves with them
  inSeat?: Seat
}

export interface Duel {
  arena: Arena
  archers: Record<Seat, Archer>
  turn: Seat
  // Turns taken this round, both archers' together
  turns: number
  steps: number
  // Sideways acceleration on an arrow, + to the right
  wind: number
  arrows: StuckArrow[]
  // Each archer's shot before, drawn for them to range from
  last: Partial<Record<Seat, Shot>>
  winner: Seat | null
}
