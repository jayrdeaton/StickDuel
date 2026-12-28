import { short } from './engine/pass'
import type { Pace } from './engine/types'

// A rider's place in from their own edge of the window, as a share of it, leaving room ahead for the lance
const IN_FROM_EDGE = 0.2

export interface View {
  // The world's x at the window's middle
  x: number
  y: number
}

export const scaleFor = (width: number, ground: number) => Math.min(width / 470, ground / 260, 1.6)

/** What one rider's half of the window looks at: that rider, until they're near enough that both halves are one picture */
export function halfView(seat: 1 | 2, pace: Pace, t: number, width: number, scale: number): View {
  'worklet'
  const ahead = ((0.5 - IN_FROM_EDGE) * width) / scale
  const x = Math.max(0, short(pace, t) - ahead)
  return { x: seat === 1 ? -x : x, y: 0 }
}
