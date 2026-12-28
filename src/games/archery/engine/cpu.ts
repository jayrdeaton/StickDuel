import { otherSeat } from '../../shared/seats'
import { groundY } from './arena'
import { ARM_POWER, DUCK_MAX_ANGLE, GRAVITY, MAX_SPEED } from './constants'
import { canDuck, step, stepTo, toggleDuck } from './duel'
import { bowAt, fly } from './flight'
import { restPose } from './pose'
import type { Aim, CpuLevel, Duel } from './types'

interface Skill {
  // How far off the CPU's first shot is, in degrees (a standard deviation) and as a share of the draw
  angle: number
  power: number
  // What each shot of the round leaves of that, down to `floor`: it finds its range as a person does
  learns: number
  floor: number
  moves: number
  ducks: number
}

export const SKILLS: Record<CpuLevel, Skill> = {
  easy: { angle: 6, power: 0.2, learns: 0.62, floor: 0.07, moves: 0.1, ducks: 0 },
  normal: { angle: 5, power: 0.16, learns: 0.52, floor: 0.07, moves: 0.25, ducks: 0.1 },
  hard: { angle: 4, power: 0.12, learns: 0.35, floor: 0.04, moves: 0.4, ducks: 0.2 }
}

const DEGREE = Math.PI / 180

function gaussian(rng: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng())
}

// How far up the target it goes for, from the hip (0) to the shoulder (1) and the head past it: a lowered bow arm covers the chest
const TARGETS = [0.5, 1, 1.5]

/** The draw that carries an arrow at `angle` through that part of the target, worked out in wind, or null where none does */
export function drawFor(duel: Duel, angle: number, height: number): number | null {
  const shooter = duel.archers[duel.turn]
  const target = duel.archers[otherSeat(duel.turn)]
  const from = bowAt(shooter, groundY(duel.arena, shooter.x), angle)
  const pose = restPose(target)
  const forward = (target.x + pose.hip.x + (pose.shoulder.x - pose.hip.x) * height - from.x) * shooter.facing
  const up = from.y - (groundY(duel.arena, target.x) + pose.hip.y + (pose.shoulder.y - pose.hip.y) * height)
  const cot = Math.cos(angle) / Math.sin(angle)
  const squared = (forward - up * cot) / ((GRAVITY * cot + duel.wind * shooter.facing) / 2)
  if (!Number.isFinite(squared) || squared <= 0) return null
  const t = Math.sqrt(squared)
  const power = (up + (GRAVITY * squared) / 2) / (Math.sin(angle) * t) / (MAX_SPEED * (shooter.armHit ? ARM_POWER : 1))
  return power > 0.1 && power <= 1 ? power : null
}

/** A shot that brings the target down, or null: the first found going up from `from`, a share of the way through the angles,
 * and round again from the lowest. Drawn to a whole hundredth, as a person's is. */
export function cleanShot(duel: Duel, from = 0): Aim | null {
  const highest = duel.archers[duel.turn].ducking ? DUCK_MAX_ANGLE / DEGREE : 74
  const count = Math.floor((highest - 6) / 4) + 1
  for (let i = 0; i < count; i++) {
    const angle = (6 + ((Math.floor(from * count) + i) % count) * 4) * DEGREE
    for (const height of TARGETS) {
      const power = drawFor(duel, angle, height)
      if (power === null) continue
      const aim = { angle, power: Math.round(power * 100) / 100 }
      const { outcome } = fly(duel, aim)
      if (outcome === 'head' || outcome === 'torso') return aim
    }
  }
  return null
}

export interface CpuPlan {
  // What it does before it draws, in order
  moves: ('left' | 'right' | 'duck')[]
  aim: Aim
}

export function planTurn(start: Duel, level: CpuLevel, rng: () => number = Math.random): CpuPlan {
  const skill = SKILLS[level]
  const moves: CpuPlan['moves'] = []
  let duel = start
  if (rng() < skill.moves) {
    const direction = rng() < 0.5 ? 1 : -1
    for (let left = 1 + Math.floor(rng() * 3); left > 0 && stepTo(duel, direction) !== null; left--) {
      duel = step(duel, direction)
      moves.push(direction === 1 ? 'right' : 'left')
    }
  }
  if (rng() < skill.ducks && canDuck(duel)) {
    const ducked = toggleDuck(duel)
    // Not into a stance it can't shoot from
    if (cleanShot(ducked)) {
      duel = ducked
      moves.push('duck')
    }
  }
  // Mostly the flatter ones, as a person would
  const best = cleanShot(duel, rng() ** 1.6) ?? { angle: 50 * DEGREE, power: 0.8 }
  const off = Math.max(skill.floor, skill.learns ** Math.floor(start.turns / 2))
  // Long or short by half that to half as much again: never a lucky first arrow from out of sight
  const long = (rng() < 0.5 ? -1 : 1) * (0.5 + rng())
  return { moves, aim: { angle: best.angle + gaussian(rng) * skill.angle * off * DEGREE, power: Math.min(1, Math.max(0.15, best.power * (1 + long * skill.power * off))) } }
}
