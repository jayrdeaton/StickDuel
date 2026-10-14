import { circleVsCircle, circleVsRect } from '@tastic/physics'

import { ARROW_TIP_RADIUS, MAX_FLIGHT_SAMPLES, TRAJECTORY_SAMPLE_DT_MS } from '@/constants/game'
import { MatchConfig, PlayerId, PlayerState, ShotOutcome, ShotRecord, Vector2 } from '@/types'

import { getBowOriginY, getHitZones, HitZoneName } from './hitZones'
import { computeLaunch } from './trajectory'

export interface ResolveShotInput {
  shooter: PlayerState
  target: PlayerState
  pull: Vector2
  turnNumber: number
  config: MatchConfig
}

export interface ResolvedShot {
  record: ShotRecord
  updatedTarget: PlayerState
  hitZone: HitZoneName | null
  winner: PlayerId | null
}

export function classifyHit(zone: HitZoneName, impactAngleDeg: number, config: MatchConfig): ShotOutcome {
  switch (zone) {
    case 'head':
      return 'hit-head'
    case 'torso':
      return 'hit-torso'
    case 'arm':
      return 'hit-arm'
    case 'leg':
      return impactAngleDeg >= config.pinAngleThresholdDegrees ? 'hit-foot-pin' : 'hit-leg'
  }
}

/**
 * Pure, deterministic shot resolution: turns a shooter's pull-back drag into
 * a closed-form parabolic arrow path, sample-tests it against the target's
 * hit zones every ~16ms of flight (via @tastic/physics's circle collision
 * tests, treating the arrow tip as a small moving circle), and returns the
 * resulting ShotRecord plus the target's post-hit state. No React/Redux
 * here - resolveShot is unit-testable on its own.
 */
export function resolveShot({ shooter, target, pull, turnNumber, config }: ResolveShotInput): ResolvedShot {
  const launch = computeLaunch(pull, config, shooter.armHit, shooter.isDucking)
  const origin: Vector2 = { x: shooter.x, y: getBowOriginY(shooter.isDucking, config.groundY) }
  const targetZones = getHitZones(target, config.groundY)

  const dt = TRAJECTORY_SAMPLE_DT_MS / 1000
  const path: Vector2[] = [{ ...origin }]
  let x = origin.x
  let y = origin.y
  let vy = launch.velocity.y
  const vx = launch.velocity.x

  let outcome: ShotOutcome = 'miss'
  let hitZone: HitZoneName | null = null

  for (let i = 0; i < MAX_FLIGHT_SAMPLES; i++) {
    vy += config.gravity * dt
    x += vx * dt
    y += vy * dt
    path.push({ x, y })

    const tip = { position: { x, y }, radius: ARROW_TIP_RADIUS }
    const hit = targetZones.find((z) => (z.shape.type === 'circle' ? circleVsCircle(tip, { position: z.shape.position, radius: z.shape.radius }) : circleVsRect(tip, z.shape)).hit)

    if (hit) {
      hitZone = hit.zone
      const impactAngleDeg = (Math.atan2(Math.abs(vy), Math.abs(vx)) * 180) / Math.PI
      outcome = classifyHit(hit.zone, impactAngleDeg, config)
      break
    }

    if (y >= config.groundY || x < -50 || x > config.arenaWidth + 50) break
  }

  const record: ShotRecord = { turnNumber, playerId: shooter.id, origin, path, outcome, wasDucking: shooter.isDucking }

  let updatedTarget: PlayerState = target
  let winner: PlayerId | null = null

  switch (outcome) {
    case 'hit-head':
    case 'hit-torso':
      updatedTarget = { ...target, alive: false }
      winner = shooter.id
      break
    case 'hit-arm':
      updatedTarget = { ...target, armHit: true }
      break
    case 'hit-leg':
      updatedTarget = { ...target, legHitCount: target.legHitCount + 1 }
      break
    case 'hit-foot-pin':
      updatedTarget = { ...target, isPinned: true }
      break
    case 'miss':
      break
  }

  return { record, updatedTarget, hitZone, winner }
}

/** Step-cost multiplier for a player's current leg-hit count: 1x -> 2x -> 4x. */
export function stepCostMultiplier(legHitCount: number): number {
  return 2 ** Math.min(legHitCount, 2)
}
