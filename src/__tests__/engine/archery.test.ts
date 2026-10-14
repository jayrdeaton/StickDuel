import { DEFAULT_MATCH_CONFIG } from '@/constants/game'
import { classifyHit, resolveShot, stepCostMultiplier } from '@/engine/archery'
import { computeLaunch } from '@/engine/trajectory'
import { MatchConfig, PlayerState } from '@/types'

function makePlayer(overrides: Partial<PlayerState>): PlayerState {
  return { id: 'p1', x: 100, facing: 'right', alive: true, isDucking: false, legHitCount: 0, armHit: false, isPinned: false, color: '#000000', profileId: null, ...overrides }
}

const flatConfig: MatchConfig = { ...DEFAULT_MATCH_CONFIG, gravity: 0 }

describe('resolveShot', () => {
  it('hits the torso on a flat (zero-gravity), full-power shot toward the target', () => {
    const shooter = makePlayer({ id: 'p1', x: 100, facing: 'right' })
    // facing 'right' points the target's bow arm away from the shooter, so a flat
    // shot at bow-hand height (which sits inside both the arm's and torso's y-range
    // by design) reaches the torso's x-range first instead of clipping the arm.
    const target = makePlayer({ id: 'p2', x: 300, facing: 'right' })

    // Pulling straight back (negative x, sign=-1 in computeAimVector) sends the arrow
    // toward +x. With zero gravity and pull.y=0 the flight height never changes from
    // the bow-hand origin - a scale-independent way to assert a torso hit without
    // knowing computeAimVector's exact power curve.
    const pull = { x: -flatConfig.maxPullDistance, y: 0 }

    const result = resolveShot({ shooter, target, pull, turnNumber: 1, config: flatConfig })

    expect(result.hitZone).toBe('torso')
    expect(result.record.outcome).toBe('hit-torso')
    expect(result.updatedTarget.alive).toBe(false)
    expect(result.winner).toBe('p1')
  })

  it('misses when the pull sends the arrow away from the target', () => {
    const shooter = makePlayer({ id: 'p1', x: 100, facing: 'right' })
    const target = makePlayer({ id: 'p2', x: 300, facing: 'right' })

    // Positive x pull sends the arrow toward -x (away from the target at +x).
    const pull = { x: flatConfig.maxPullDistance, y: 0 }

    const result = resolveShot({ shooter, target, pull, turnNumber: 1, config: flatConfig })

    expect(result.hitZone).toBeNull()
    expect(result.record.outcome).toBe('miss')
    expect(result.updatedTarget).toBe(target)
    expect(result.winner).toBeNull()
  })

  it('reduces launch speed when the shooter has a hit arm', () => {
    const pull = { x: -flatConfig.maxPullDistance, y: 0 }
    const full = computeLaunch(pull, flatConfig, false, false)
    const reduced = computeLaunch(pull, flatConfig, true, false)

    const fullSpeed = Math.hypot(full.velocity.x, full.velocity.y)
    const reducedSpeed = Math.hypot(reduced.velocity.x, reduced.velocity.y)

    expect(reducedSpeed).toBeCloseTo(fullSpeed * flatConfig.armHitPowerMultiplier, 5)
  })

  it('clamps the launch angle to the duck arc cap while ducking', () => {
    // A near-vertical pull would launch far above the duck cap if unclamped.
    const pull = { x: -1, y: flatConfig.maxPullDistance }
    const launch = computeLaunch(pull, flatConfig, false, true)

    expect(Math.abs(launch.angleDeg)).toBeLessThanOrEqual(flatConfig.duckArcCapDegrees + 0.01)
  })

  it('applies armHit to the target on an arm-zone hit, without ending the match', () => {
    const shooter = makePlayer({ id: 'p1', x: 100, facing: 'right' })
    // facing 'left' points the target's bow arm toward the shooter, so it sits
    // in front of the torso along the flat shot's path.
    const target = makePlayer({ id: 'p2', x: 300, facing: 'left' })

    const pull = { x: -flatConfig.maxPullDistance, y: 0 }

    const result = resolveShot({ shooter, target, pull, turnNumber: 1, config: flatConfig })

    expect(result.hitZone).toBe('arm')
    expect(result.record.outcome).toBe('hit-arm')
    expect(result.updatedTarget.armHit).toBe(true)
    expect(result.updatedTarget.alive).toBe(true)
    expect(result.winner).toBeNull()
  })
})

describe('classifyHit', () => {
  const config = DEFAULT_MATCH_CONFIG

  it('always classifies head/torso/arm zones directly, independent of angle', () => {
    expect(classifyHit('head', 0, config)).toBe('hit-head')
    expect(classifyHit('head', 90, config)).toBe('hit-head')
    expect(classifyHit('torso', 0, config)).toBe('hit-torso')
    expect(classifyHit('arm', 90, config)).toBe('hit-arm')
  })

  it('classifies a shallow leg impact as hit-leg', () => {
    expect(classifyHit('leg', config.pinAngleThresholdDegrees - 1, config)).toBe('hit-leg')
  })

  it('classifies a steep leg impact at/above the pin threshold as hit-foot-pin', () => {
    expect(classifyHit('leg', config.pinAngleThresholdDegrees, config)).toBe('hit-foot-pin')
    expect(classifyHit('leg', 89, config)).toBe('hit-foot-pin')
  })
})

describe('stepCostMultiplier', () => {
  it('stacks 1x -> 2x -> 4x and caps at 4x for further leg hits', () => {
    expect(stepCostMultiplier(0)).toBe(1)
    expect(stepCostMultiplier(1)).toBe(2)
    expect(stepCostMultiplier(2)).toBe(4)
    expect(stepCostMultiplier(3)).toBe(4)
  })
})
