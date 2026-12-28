import type { Seat } from '@tastic/shell'

import { otherSeat } from '../../shared/seats'
import { LANCE_S, PACES, RAMP_S, REACH, SHARP_BONUS, SHARP_S, SHIELD_S, SLOW_S, STRENGTH } from './constants'
import type { Blow, Clash, Height, Pace, Rider, Riders } from './types'

export function facingOf(seat: Seat): 1 | -1 {
  'worklet'
  return seat === 1 ? 1 : -1
}

/** Both at their own end: lances up, shields wherever they were held last */
export const freshRiders = (before?: Riders): Riders => ({
  1: { shield: before?.[1].shield ?? 'middle', shieldAt: -1, lance: null },
  2: { shield: before?.[2].shield ?? 'middle', shieldAt: -1, lance: null }
})

export const moveShield = (rider: Rider, to: Height, at: number): Rider => (rider.shield === to ? rider : { ...rider, shield: to, shieldAt: at })

/** Lowers the lance, the one time a pass allows it */
export const lowerLance = (rider: Rider, height: Height, at: number): Rider => (rider.lance ? rider : { ...rider, lance: { height, at } })

/** How far a horse has come, t seconds in: up to speed, then steady, then pulling up once they've met */
export function travelled(pace: Pace, t: number): number {
  'worklet'
  const { seconds, speed } = PACES[pace]
  const steady = (s: number) => (s < RAMP_S ? (speed * s * s) / (2 * RAMP_S) : speed * (s - RAMP_S / 2))
  return t <= seconds ? steady(Math.max(0, t)) : steady(seconds) + speed * SLOW_S * (1 - Math.exp((seconds - t) / SLOW_S))
}

/** How far short of the middle a rider is, t seconds in: negative once they're through */
export function short(pace: Pace, t: number): number {
  'worklet'
  return REACH + travelled(pace, PACES[pace].seconds) - travelled(pace, t)
}

/** The last moment a lance can be lowered, and the first at which it's a sharp strike */
export const lastMoment = (pace: Pace) => PACES[pace].seconds - LANCE_S
export const sharpFrom = (pace: Pace) => lastMoment(pace) - SHARP_S

function blow(from: Rider, onto: Rider, pace: Pace): Blow {
  const { lance } = from
  if (!lance) return { verdict: 'up', height: null, sharp: false, strength: 0 }
  const { height, at } = lance
  if (at > lastMoment(pace)) return { verdict: 'late', height, sharp: false, strength: 0 }
  const sharp = at >= sharpFrom(pace)
  // A shield on its way stops nothing, where it was or where it's going
  const covered = onto.shield === height && onto.shieldAt <= PACES[pace].seconds - SHIELD_S
  return covered ? { verdict: 'blocked', height, sharp, strength: 0 } : { verdict: 'hit', height, sharp, strength: STRENGTH[height] + (sharp ? SHARP_BONUS : 0) }
}

/** What happens as they meet */
export function clash(riders: Riders, pace: Pace): Clash {
  const blows = { 1: blow(riders[1], riders[2], pace), 2: blow(riders[2], riders[1], pace) }
  const [one, two] = [blows[1].strength, blows[2].strength]
  if (one === 0 && two === 0) return { blows, down: [], winner: null }
  if (one === two) return { blows, down: [1, 2], winner: null }
  const winner: Seat = one > two ? 1 : 2
  return { blows, down: [otherSeat(winner)], winner }
}
