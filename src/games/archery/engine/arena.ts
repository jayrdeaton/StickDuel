import { circleVsRect } from '@tastic/physics'

import { TIP_RADIUS, WALL_WIDTH } from './constants'
import type { Arena, ArenaChoice, ArenaKind, Vec } from './types'

export const ARENA_KINDS: readonly ArenaKind[] = ['field', 'wall', 'hill', 'cliff']

// Both flat again by NEAR_X, where archers can stand
const HILL_WIDTH = 350
const CLIFF_HALF = 500

export function makeArena(choice: ArenaChoice, rng: () => number): Arena {
  const kind = choice === 'mixed' ? ARENA_KINDS[Math.floor(rng() * ARENA_KINDS.length)] : choice
  const spread = { field: [0, 0], wall: [300, 550], hill: [300, 550], cliff: [180, 380] }[kind]
  return { kind, height: spread[0] + rng() * (spread[1] - spread[0]), high: rng() < 0.5 ? -1 : 1 }
}

/** The ground's y at x: 0, or less where it's higher */
export function groundY(arena: Arena, x: number): number {
  'worklet'
  if (arena.kind === 'hill') return -arena.height * Math.exp(-((x / HILL_WIDTH) ** 2))
  if (arena.kind === 'cliff') {
    const k = Math.min(1, Math.max(0, (x * arena.high + CLIFF_HALF) / (CLIFF_HALF * 2)))
    return -arena.height * k * k * (3 - 2 * k)
  }
  return 0
}

export function wallRect(arena: Arena) {
  return arena.kind === 'wall' ? { x: -WALL_WIDTH / 2, y: -arena.height, width: WALL_WIDTH, height: arena.height } : null
}

export function hitsWall(arena: Arena, tip: Vec): boolean {
  const wall = wallRect(arena)
  return wall !== null && circleVsRect({ position: tip, radius: TIP_RADIUS }, wall).hit
}
