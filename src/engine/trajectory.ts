import { computeAimVector } from '@tastic/input'

import { MatchConfig, Vector2 } from '@/types'

export interface Launch {
  velocity: Vector2
  power: number // 0..1, raw pull strength before arm/duck adjustments
  angleDeg: number // launch angle, degrees above horizontal (positive = up)
}

/**
 * Converts a raw pull-back drag into a launch velocity. @tastic/input's
 * computeAimVector with sign=-1 gives the archery "pull back, opposite of
 * where the arrow flies" feel: dragging away from the target is what
 * launches the arrow toward it.
 */
export function computeLaunch(pull: Vector2, config: MatchConfig, armHit: boolean, isDucking: boolean): Launch {
  const maxSpeed = config.maxPullDistance * config.powerScale
  const { velocity, power } = computeAimVector(pull, config.maxPullDistance, maxSpeed, -1)

  let vx = velocity.x
  let vy = velocity.y

  if (armHit) {
    vx *= config.armHitPowerMultiplier
    vy *= config.armHitPowerMultiplier
  }

  if (isDucking) {
    const capRad = (config.duckArcCapDegrees * Math.PI) / 180
    const angleRad = Math.atan2(-vy, vx)
    if (Math.abs(angleRad) > capRad || vy > 0) {
      // clamp to the duck arc cap while preserving speed and shot direction (left/right)
      const speed = Math.hypot(vx, vy)
      const dir = vx >= 0 ? 1 : -1
      vx = dir * speed * Math.cos(capRad)
      vy = -speed * Math.sin(capRad)
    }
  }

  return { velocity: { x: vx, y: vy }, power, angleDeg: Math.atan2(-vy, vx) * (180 / Math.PI) }
}

/** Pure closed-form parabola sampler — no hit testing, used for live/ghost previews. */
export function sampleTrajectory(origin: Vector2, velocity: Vector2, config: MatchConfig, dtMs: number, maxSamples: number): Vector2[] {
  const dt = dtMs / 1000
  const points: Vector2[] = [{ ...origin }]
  let x = origin.x
  let y = origin.y
  let vy = velocity.y
  const vx = velocity.x

  for (let i = 0; i < maxSamples; i++) {
    vy += config.gravity * dt
    x += vx * dt
    y += vy * dt
    points.push({ x, y })
    if (y >= config.groundY) break
    if (x < -50 || x > config.arenaWidth + 50) break
  }

  return points
}
