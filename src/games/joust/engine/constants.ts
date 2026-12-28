import type { Height, Pace } from './types'

export const HEIGHTS: readonly Height[] = ['high', 'middle', 'low']

// A higher hit beats a lower one, and one struck late beats the same height, or the one above, struck early
export const STRENGTH: Record<Height, number> = { high: 3, middle: 2, low: 1 }
export const SHARP_BONUS = 1.5

// Seconds a lance takes to come down, and a shield to move. Until it's there a lance hits nothing and a shield stops nothing.
export const LANCE_S = 0.3
export const SHIELD_S = 0.2
// How long, before it's too late, a strike is sharp: about what it takes to see one coming and move a shield
export const SHARP_S = 0.35

// The charge: seconds until they meet, and units a second once the horses are up to speed
export const PACES: Record<Pace, { seconds: number; speed: number }> = {
  trot: { seconds: 5, speed: 300 },
  canter: { seconds: 4, speed: 420 },
  gallop: { seconds: 3.2, speed: 560 }
}
export const RAMP_S = 1
// Pulling up again, past each other
export const SLOW_S = 0.7

// How far from the middle each is as the lances land
export const REACH = 66
