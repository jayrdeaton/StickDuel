import type { Seat } from '@tastic/shell'

import { groundY, makeArena } from './arena'
import { DUCK_COST, EDGE_X, MIN_GAP, START_GAP, STEP_LENGTH, WALL_WIDTH, WIND_MAX } from './constants'
import { fly, hits, otherSeat } from './flight'
import type { Aim, Archer, ArenaChoice, Duel, Shot, WindChoice } from './types'

export interface DuelRules {
  arena: ArenaChoice
  wind: WindChoice
  // Steps an archer has each turn
  steps: number
}

const rollWind = (choice: WindChoice, rng: () => number) => Math.round((rng() * 2 - 1) * WIND_MAX[choice])

const archer = (seat: Seat, x: number): Archer => ({ seat, x, facing: seat === 1 ? 1 : -1, ducking: false, legHits: 0, armHit: false, pinned: false, alive: true })

export function startDuel(rules: DuelRules, first: Seat, rng: () => number = Math.random): Duel {
  const arena = makeArena(rules.arena, rng)
  const gap = START_GAP.min + rng() * (START_GAP.max - START_GAP.min)
  return { arena, archers: { 1: archer(1, -gap / 2), 2: archer(2, gap / 2) }, turn: first, turns: 0, steps: rules.steps, wind: rollWind(rules.wind, rng), arrows: [], last: {}, winner: null }
}

/** A step costs 1, then 2, then 4 as the legs are hit */
export const stepCost = (legHits: number) => 2 ** Math.min(legHits, 2)

/** Where a step would take the turn's archer, or null if they can't: pinned, out of steps, or something's in the way */
export function stepTo(duel: Duel, direction: 1 | -1): number | null {
  const mover = duel.archers[duel.turn]
  if (mover.pinned || mover.ducking || duel.winner || duel.steps < stepCost(mover.legHits)) return null
  const x = mover.x + direction * STEP_LENGTH
  const other = duel.archers[otherSeat(duel.turn)]
  if (Math.abs(x) > EDGE_X || Math.abs(x - other.x) < MIN_GAP) return null
  if (duel.arena.kind === 'wall' && Math.abs(x) < WALL_WIDTH / 2 + 24) return null
  return x
}

const withArcher = (duel: Duel, seat: Seat, change: Partial<Archer>): Duel['archers'] => ({ ...duel.archers, [seat]: { ...duel.archers[seat], ...change } })

export function step(duel: Duel, direction: 1 | -1): Duel {
  const x = stepTo(duel, direction)
  if (x === null) return duel
  return { ...duel, archers: withArcher(duel, duel.turn, { x }), steps: duel.steps - stepCost(duel.archers[duel.turn].legHits) }
}

export const canDuck = (duel: Duel) => duel.winner === null && (duel.archers[duel.turn].ducking || duel.steps >= DUCK_COST)

/** Ducks until the archer's next turn, or stands back up and has the steps back */
export function toggleDuck(duel: Duel): Duel {
  if (!canDuck(duel)) return duel
  const { ducking } = duel.archers[duel.turn]
  return { ...duel, archers: withArcher(duel, duel.turn, { ducking: !ducking }), steps: duel.steps + (ducking ? DUCK_COST : -DUCK_COST) }
}

/** Looses the arrow, and what it did to whoever it hit. The turn passes with nextTurn, once it has been seen. */
export function shoot(duel: Duel, aim: Aim): { duel: Duel; shot: Shot } {
  const shot = fly(duel, aim)
  const seat = otherSeat(duel.turn)
  const hurt = duel.archers[seat]
  let archers = duel.archers
  let winner = duel.winner
  if (shot.outcome === 'head' || shot.outcome === 'torso') {
    archers = withArcher(duel, seat, { alive: false })
    winner = duel.turn
  } else if (shot.outcome === 'arm') archers = withArcher(duel, seat, { armHit: true })
  else if (shot.outcome === 'leg') archers = withArcher(duel, seat, { legHits: hurt.legHits + 1 })
  else if (shot.outcome === 'pin') archers = withArcher(duel, seat, { pinned: true })

  const inArcher = hits(shot.outcome)
  const at = inArcher ? { x: shot.end.x - hurt.x, y: shot.end.y - groundY(duel.arena, hurt.x) } : shot.end
  // One in a leg or an arm falls out as they move; only a pin stays, in the foot it holds
  const stays = shot.outcome === 'ground' || shot.outcome === 'wall' || shot.outcome === 'pin'
  const arrows = stays ? [...duel.arrows, { ...at, angle: shot.endAngle, seat: duel.turn, ...(inArcher ? { inSeat: seat } : {}) }] : duel.arrows
  return { shot, duel: { ...duel, archers, winner, arrows, turns: duel.turns + 1, last: { ...duel.last, [duel.turn]: shot } } }
}

/** The other archer's turn: they stand up, with a full set of steps and the wind changed */
export function nextTurn(duel: Duel, rules: DuelRules, rng: () => number = Math.random): Duel {
  if (duel.winner) return duel
  const turn = otherSeat(duel.turn)
  return { ...duel, turn, archers: withArcher(duel, turn, { ducking: false }), steps: rules.steps, wind: rollWind(rules.wind, rng) }
}
