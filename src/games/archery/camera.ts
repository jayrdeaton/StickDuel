import { groundY } from './engine/arena'
import { arrowAt } from './engine/flight'
import type { Archer, Arena, Shot } from './engine/types'

export interface Camera {
  // The world x in the middle of the window, the world y at the ground line, and points per world unit
  x: number
  y: number
  scale: number
}

// Points of sky an archer needs over them, under the match's own header
const HEADROOM = 220
// How long the camera takes to catch the arrow up, and to settle where it lands
const EASE_S = 0.5
// How much wider the view gets while the arrow's on its way
const WIDEN = 0.35

/** Where the ground's line is drawn, from the top: the controls sit in the soil under it */
export const groundLine = (height: number) => Math.round(Math.max(height * 0.66, height - 260))

export const viewScale = (width: number, height: number) => Math.min(1.5, width / 300, groundLine(height) / (HEADROOM + 100))

/** On one archer alone, standing to the back of the window with the way they're shooting in front of them */
export function onArcher(archer: Pick<Archer, 'x' | 'facing'>, arena: Arena, width: number, height: number): Camera {
  const scale = viewScale(width, height)
  return { x: archer.x + archer.facing * Math.min(250, (width / scale) * 0.22), y: groundY(arena, archer.x), scale }
}

/** With the arrow, t seconds into its flight: from the archer's view to wherever it comes down */
export function onArrow(from: Camera, shot: Shot, arena: Arena, sky: number, still: boolean, t: number): Camera {
  'worklet'
  const smooth = (v: number) => {
    const k = Math.min(1, Math.max(0, v))
    return k * k * (3 - 2 * k)
  }
  const tip = arrowAt(shot.origin, shot.velocity, shot.wind, t)
  const wide = still ? 0 : WIDEN * smooth(t / EASE_S) * smooth((shot.duration - t) / EASE_S)
  const scale = from.scale * (1 - wide)
  // A shot into the archer's own feet is over before it's caught up
  const caught = smooth(t / Math.min(EASE_S, shot.duration))
  // Up with the arrow once it's most of the way up the sky, else along the ground
  return { x: tip.x + (from.x - shot.origin.x) * (1 - caught), y: Math.min(groundY(arena, tip.x), tip.y + (sky * 0.6) / scale), scale }
}
