import type { WindChoice } from './types'

export const GRAVITY = 900
export const MAX_SPEED = 2400
// An arm hit weakens the draw. MAX_SPEED leaves such an archer able to reach any distance in any wind (engine tests).
export const ARM_POWER = 0.9

// Drag, in points on the screen, not world units: a pull feels the same whatever the camera's doing
export const FULL_PULL = 180
export const CANCEL_PULL = 18

export const MAX_ANGLE = (85 * Math.PI) / 180
export const MIN_ANGLE = (-60 * Math.PI) / 180
export const DUCK_MAX_ANGLE = (38 * Math.PI) / 180
// A leg hit from steeper than this goes through the foot into the ground
export const PIN_ANGLE = (52 * Math.PI) / 180

// How far from the middle an archer can be, each on their own side. Always many screens apart: neither ever sees the other
// while aiming, and finding the range by trial and error is the game.
export const NEAR_X = 850
export const EDGE_X = 2000
export const START_X = { min: 1000, max: 1900 }

// A turn's worth of steps is enough to spoil the range the other archer had found
export const STEP_LENGTH = 30
export const DUCK_COST = 2

export const WALL_WIDTH = 60
export const TIP_RADIUS = 2

export const WIND_MAX: Record<WindChoice, number> = { none: 0, breeze: 40, gale: 80 }

// The arrow is tested this often along its flight, and more finely around the target: under 3 world units at full speed,
// thinner than any limb
export const FLIGHT_DT = 1 / 240
export const FLIGHT_FINE_DT = 1 / 960
// Above every hill, wall and archer there's nothing to hit, so it's hardly tested
export const OPEN_SKY = -700
export const FLIGHT_SKY_DT = 1 / 60
export const FLIGHT_MAX_S = 8
// Out of play this far past the edge
export const OUT_X = 5200
