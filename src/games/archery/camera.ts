import type { Duel } from './engine/types'

export interface Camera {
  // The world x in the middle of the window, and points per world unit
  x: number
  scale: number
}

// Beside each archer, for the bow arm and a step
const MARGIN = 85
const MAX_SCALE = 1.7
// Points of sky the archers need over them, under the match's own header
const HEADROOM = 220

/** Where the ground's line is drawn, from the top: the controls sit in the soil under it */
export const groundLine = (height: number) => Math.round(Math.max(height * 0.66, height - 260))

/** Both archers in the window, as big as they fit */
export function frameDuel(duel: Duel, width: number, height: number): Camera {
  const { 1: one, 2: two } = duel.archers
  const span = Math.abs(two.x - one.x) + MARGIN * 2
  return { x: (one.x + two.x) / 2, scale: Math.min(MAX_SCALE, width / span, groundLine(height) / (HEADROOM + 100)) }
}
