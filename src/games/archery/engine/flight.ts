import { circleVsCircle } from '@tastic/physics'
import type { Seat } from '@tastic/shell'

import { groundY, hitsWall } from './arena'
import { ARM_POWER, CANCEL_PULL, DUCK_MAX_ANGLE, FLIGHT_DT, FLIGHT_FINE_DT, FLIGHT_MAX_S, FLIGHT_SKY_DT, FULL_PULL, GRAVITY, MAX_ANGLE, MAX_SPEED, MIN_ANGLE, OPEN_SKY, OUT_X, PIN_ANGLE, TIP_RADIUS } from './constants'
import { type Limb, limbs, poseOf, restPose } from './pose'
import type { Aim, Archer, Duel, Outcome, Shot, Vec } from './types'

export const otherSeat = (seat: Seat): Seat => (seat === 1 ? 2 : 1)

/** A drag back from anywhere on the screen, as the bow it draws. Pulling the wrong way aims straight up or down, never behind.
 * In whole degrees and hundredths of the draw, as the readout shows them, so the same numbers are always the same shot. */
export function aimFrom(pullX: number, pullY: number, facing: 1 | -1, ducking: boolean): Aim {
  'worklet'
  const forward = -pullX * facing
  const angle = forward <= 0 && pullY === 0 ? 0 : Math.atan2(pullY, Math.max(forward, 0))
  const held = Math.min(ducking ? DUCK_MAX_ANGLE : MAX_ANGLE, Math.max(MIN_ANGLE, angle))
  return { angle: (Math.round((held * 180) / Math.PI) * Math.PI) / 180, power: Math.round(Math.min(1, Math.hypot(pullX, pullY) / FULL_PULL) * 100) / 100 }
}

/** Too short a pull to mean it: the string is let down and the turn goes on */
export const isCancel = (pullX: number, pullY: number) => {
  'worklet'
  return Math.hypot(pullX, pullY) < CANCEL_PULL
}

export function launch(aim: Aim, facing: 1 | -1, armHit: boolean): Vec {
  'worklet'
  const speed = MAX_SPEED * aim.power * (armHit ? ARM_POWER : 1)
  return { x: facing * Math.cos(aim.angle) * speed, y: -Math.sin(aim.angle) * speed }
}

/** Where an arrow is t seconds after it leaves the string */
export function arrowAt(origin: Vec, velocity: Vec, wind: number, t: number): Vec {
  'worklet'
  return { x: origin.x + velocity.x * t + (wind * t * t) / 2, y: origin.y + velocity.y * t + (GRAVITY * t * t) / 2 }
}

export function arrowAngle(velocity: Vec, wind: number, t: number): number {
  'worklet'
  return Math.atan2(velocity.y + GRAVITY * t, velocity.x + wind * t)
}

/** The bow hand, in the world, of an archer aiming at `angle` */
export function bowAt(archer: Archer, feetY: number, angle: number): Vec {
  const { bowHand } = poseOf({ facing: archer.facing, duck: archer.ducking ? 1 : 0, angle, draw: 1 })
  return { x: archer.x + bowHand.x, y: feetY + bowHand.y }
}

function touches(limb: Limb, feet: Vec, tip: Vec): boolean {
  const ax = feet.x + limb.from.x
  const ay = feet.y + limb.from.y
  const dx = limb.to.x - limb.from.x
  const dy = limb.to.y - limb.from.y
  const length = dx * dx + dy * dy
  const k = length === 0 ? 0 : Math.min(1, Math.max(0, ((tip.x - ax) * dx + (tip.y - ay) * dy) / length))
  return circleVsCircle({ position: tip, radius: TIP_RADIUS }, { position: { x: ax + dx * k, y: ay + dy * k }, radius: limb.radius }).hit
}

/** Flies an arrow from the turn's archer until it hits something. Pure: the same aim always lands in the same place. */
export function fly(duel: Duel, aim: Aim): Shot {
  const { arena, wind, turn } = duel
  const shooter = duel.archers[turn]
  const target = duel.archers[otherSeat(turn)]
  const origin = bowAt(shooter, groundY(arena, shooter.x), aim.angle)
  const velocity = launch(aim, shooter.facing, shooter.armHit)
  const feet = { x: target.x, y: groundY(arena, target.x) }
  const body = limbs(restPose(target))

  let t = 0
  let tip = origin
  let outcome: Outcome = 'out'
  while (t < FLIGHT_MAX_S) {
    t += tip.y < OPEN_SKY ? FLIGHT_SKY_DT : Math.abs(tip.x - feet.x) < 90 && tip.y > feet.y - 160 ? FLIGHT_FINE_DT : FLIGHT_DT
    tip = arrowAt(origin, velocity, wind, t)
    const limb = Math.abs(tip.x - feet.x) < 60 ? body.find((part) => touches(part, feet, tip)) : undefined
    if (limb) {
      const angle = arrowAngle(velocity, wind, t)
      const steepness = Math.atan2(Math.sin(angle), Math.abs(Math.cos(angle)))
      outcome = limb.zone === 'leg' && steepness >= PIN_ANGLE ? 'pin' : limb.zone
      break
    }
    if (hitsWall(arena, tip)) {
      outcome = 'wall'
      break
    }
    if (tip.y >= groundY(arena, tip.x)) {
      outcome = 'ground'
      break
    }
    if (Math.abs(tip.x) > OUT_X) break
  }
  return { seat: turn, aim, origin, velocity, wind, duration: t, end: tip, endAngle: arrowAngle(velocity, wind, t), outcome }
}

/** It went into the other archer, somewhere */
export const hits = (outcome: Outcome) => {
  'worklet'
  return outcome !== 'ground' && outcome !== 'wall' && outcome !== 'out'
}
