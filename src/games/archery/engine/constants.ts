import type { WindChoice } from './types'

export const GRAVITY = 900
export const MAX_SPEED = 900
// An arm hit weakens the draw. MAX_SPEED leaves such an archer able to reach any distance in any wind (engine tests).
export const ARM_POWER = 0.9

// Drag, in points on the screen, not world units: a pull feels the same whatever the camera's doing
export const FULL_PULL = 130
export const CANCEL_PULL = 18

export const MAX_ANGLE = (85 * Math.PI) / 180
export const MIN_ANGLE = (-60 * Math.PI) / 180
export const DUCK_MAX_ANGLE = (38 * Math.PI) / 180
// A leg hit from steeper than this goes through the foot into the ground
export const PIN_ANGLE = (52 * Math.PI) / 180

// How far from the middle an archer can walk, and how near each other
export const EDGE_X = 265
export const MIN_GAP = 130
export const START_GAP = { min: 310, max: 470 }

export const STEP_LENGTH = 24
export const DUCK_COST = 2

export const WALL_WIDTH = 26
export const TIP_RADIUS = 2

export const WIND_MAX: Record<WindChoice, number> = { none: 0, breeze: 55, gale: 110 }

// The arrow is tested this often along its flight: under 4 world units at full speed, thinner than any limb
export const FLIGHT_DT = 1 / 240
export const FLIGHT_MAX_S = 5
// Out of play this far past the edge
export const OUT_X = 520
