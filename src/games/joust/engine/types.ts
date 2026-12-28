import type { Seat } from '@tastic/shell'

export type { CpuLevel } from '../../shared/duelStats'

// World units as in Archery: y down, the ground at 0. A rider's head is about 130 up. Each starts at their own end, seat 1 on the left.
export interface Vec {
  x: number
  y: number
}

// Where a lance is aimed or a shield held
export type Height = 'high' | 'middle' | 'low'
export type Pace = 'trot' | 'canter' | 'gallop'

/** What a rider has done so far this pass. Times are seconds into the charge. */
export interface Rider {
  shield: Height
  // When the shield last set off for where it is
  shieldAt: number
  // Lowered once a pass, and then it's committed
  lance: { height: Height; at: number } | null
}
export type Riders = Record<Seat, Rider>

// up: never lowered. late: still coming down as they met.
export type Verdict = 'up' | 'late' | 'blocked' | 'hit'
export interface Blow {
  verdict: Verdict
  height: Height | null
  // Lowered at the last moment
  sharp: boolean
  strength: number
}

export interface Clash {
  blows: Record<Seat, Blow>
  // Who's knocked off: the weaker of two hits, or both where they're even
  down: Seat[]
  // Who takes the pass, or null where nobody or both went down
  winner: Seat | null
}
