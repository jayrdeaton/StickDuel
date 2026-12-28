import { otherSeat } from '../../shared/seats'
import { groundY } from '../engine/arena'
import { EDGE_X, FULL_PULL, GRAVITY, NEAR_X, WIND_MAX } from '../engine/constants'
import { cleanShot } from '../engine/cpu'
import { type DuelRules, nextTurn, shoot, startDuel, step, stepCost, stepTo, toggleDuck } from '../engine/duel'
import { fallFrames } from '../engine/fall'
import { aimFrom, arrowAt, fly } from '../engine/flight'
import { HEAD_RADIUS, JOINTS, limbs, restPose } from '../engine/pose'
import { seeded } from '../engine/seeded'
import type { Archer, Duel } from '../engine/types'

const RULES: DuelRules = { arena: 'field', wind: 'none', steps: 5 }

const withArcher = (duel: Duel, seat: 1 | 2, change: Partial<Archer>): Duel => ({ ...duel, archers: { ...duel.archers, [seat]: { ...duel.archers[seat], ...change } } })
const field = (gap = 3000): Duel => withArcher(withArcher(startDuel(RULES, 1, seeded(1)), 1, { x: -gap / 2 }), 2, { x: gap / 2 })

describe('aiming', () => {
  it('shoots the opposite way to the drag', () => {
    const aim = aimFrom(-FULL_PULL, 0, 1, false)
    expect(aim).toEqual({ angle: 0, power: 1 })
    expect(aimFrom(FULL_PULL / 2, 0, -1, false)).toEqual({ angle: 0, power: 0.5 })
    expect(aimFrom(-50, 50, 1, false).angle).toBeCloseTo(Math.PI / 4)
  })

  it('snaps to the whole degrees and hundredths a player reads, so a shot can be repeated', () => {
    const aim = aimFrom(-90.3, 61.7, 1, false)
    expect((aim.angle * 180) / Math.PI).toBeCloseTo(34)
    expect(aim.power).toBe(0.61)
  })

  it('never aims behind, and lower while ducking', () => {
    expect(aimFrom(50, 50, 1, false).angle).toBeLessThan(Math.PI / 2)
    expect(aimFrom(-1, 100, 1, true).angle).toBeLessThan(aimFrom(-1, 100, 1, false).angle)
    // The old engine sent a duck's low shot up at its steepest instead
    expect(aimFrom(-100, -10, 1, true).angle).toBeLessThan(0)
  })
})

describe('an arrow', () => {
  it('lands where the drawn path says it does', () => {
    const shot = fly(field(), { angle: 0.5, power: 0.7 })
    const end = arrowAt(shot.origin, shot.velocity, shot.wind, shot.duration)
    expect(end.x).toBeCloseTo(shot.end.x)
    expect(end.y).toBeCloseTo(shot.end.y)
  })

  it('drifts with the wind', () => {
    const at = (wind: number) => fly({ ...field(), wind }, { angle: 1, power: 0.55 }).end.x
    expect(at(-80)).toBeLessThan(at(0))
    expect(at(80)).toBeGreaterThan(at(0))
  })

  it('hits every part of the body that is drawn, and nothing beside it', () => {
    const duel = field()
    const target = duel.archers[2]
    const seen = new Set<string>()
    const body = limbs(restPose(target))
    for (let angle = 0.1; angle < 1.4; angle += 0.02) {
      for (let power = 0.55; power <= 1; power += 0.004) {
        const shot = fly(duel, { angle, power })
        seen.add(shot.outcome)
        if (['ground', 'out', 'wall'].includes(shot.outcome)) continue
        const nearest = Math.min(
          ...body.map(({ from, to, radius }) => {
            const dx = to.x - from.x
            const dy = to.y - from.y
            const k = dx || dy ? Math.min(1, Math.max(0, ((shot.end.x - target.x - from.x) * dx + (shot.end.y - from.y) * dy) / (dx * dx + dy * dy))) : 0
            return Math.hypot(shot.end.x - target.x - from.x - dx * k, shot.end.y - from.y - dy * k) - radius
          })
        )
        expect(nearest).toBeLessThanOrEqual(2)
      }
    }
    expect([...seen]).toEqual(expect.arrayContaining(['head', 'torso', 'arm', 'leg', 'pin', 'ground']))
  })

  it('is stopped by the wall', () => {
    const duel: Duel = { ...field(), arena: { kind: 'wall', height: 550, high: 1 } }
    expect(fly(duel, { angle: 0.1, power: 1 }).outcome).toBe('wall')
    expect(cleanShot(duel)).not.toBeNull()
  })
})

describe('a turn', () => {
  it('costs double and then four times as much to step on hit legs', () => {
    expect([0, 1, 2, 3].map(stepCost)).toEqual([1, 2, 4, 4])
    const hurt = withArcher(field(), 1, { legHits: 1 })
    expect(step(hurt, -1).steps).toBe(RULES.steps - 2)
  })

  it('keeps archers far apart, each on their own ground', () => {
    let duel = { ...field(), steps: 999 }
    while (stepTo(duel, 1) !== null) duel = step(duel, 1)
    expect(duel.archers[1].x).toBeLessThanOrEqual(-NEAR_X)
    duel = { ...field(), steps: 999 }
    while (stepTo(duel, -1) !== null) duel = step(duel, -1)
    expect(duel.archers[1].x).toBeGreaterThanOrEqual(-EDGE_X)
  })

  it('keeps the wind all round, even a gale', () => {
    let duel = startDuel({ ...RULES, wind: 'gale' }, 1, seeded(2))
    const { wind } = duel
    expect(wind).not.toBe(0)
    for (let i = 0; i < 4; i++) duel = nextTurn(duel, RULES)
    expect(duel.wind).toBe(wind)
  })

  it('holds a pinned archer, who can still duck', () => {
    const pinned = withArcher(field(), 1, { pinned: true })
    expect(stepTo(pinned, 1)).toBeNull()
    expect(toggleDuck(pinned).archers[1].ducking).toBe(true)
  })

  it('gives the steps back on standing up, and stands an archer up for their next turn', () => {
    const ducked = toggleDuck(field())
    expect(ducked.steps).toBe(3)
    expect(toggleDuck(ducked).steps).toBe(5)
    const theirs = nextTurn(ducked, RULES)
    expect(theirs.archers[1].ducking).toBe(true)
    expect(nextTurn(theirs, RULES).archers[1].ducking).toBe(false)
  })

  it('ends the round on a clean hit', () => {
    const duel = field()
    const { duel: after, shot } = shoot(duel, cleanShot(duel)!)
    expect(['head', 'torso']).toContain(shot.outcome)
    expect(after.winner).toBe(1)
    expect(after.archers[2].alive).toBe(false)
    expect(nextTurn(after, RULES)).toBe(after)
  })
})

// Hurt and pinned as far apart as it gets, into the strongest wind, there's still a shot: no round can get stuck
it.each([1, 2] as const)('always leaves archer %i a shot', (seat) => {
  for (const kind of ['field', 'wall', 'hill', 'cliff'] as const) {
    for (const high of [1, -1] as const) {
      for (const wind of [-WIND_MAX.gale, 0, WIND_MAX.gale]) {
        const height = { field: 0, wall: 550, hill: 550, cliff: 380 }[kind]
        const base = startDuel(RULES, seat, seeded(3))
        const duel = withArcher(withArcher({ ...base, wind, arena: { kind, height, high } }, 1, { x: -EDGE_X, armHit: true, pinned: true }), 2, { x: EDGE_X, armHit: true, pinned: true })
        expect(cleanShot(duel)).not.toBeNull()
      }
    }
  }
})

describe('falling', () => {
  it('ends lying on the ground in one piece', () => {
    const duel = field()
    const arena = { kind: 'hill', height: 100, high: 1 } as const
    const target = duel.archers[otherSeat(1)]
    const pose = restPose(target)
    const frames = fallFrames(pose, { x: target.x, y: groundY(arena, target.x) }, arena, 'head', { x: 500, y: GRAVITY / 4 })
    const last = frames[frames.length - 1]
    expect(last.every(Number.isFinite)).toBe(true)
    const at = (joint: (typeof JOINTS)[number]) => ({ x: last[JOINTS.indexOf(joint) * 2], y: last[JOINTS.indexOf(joint) * 2 + 1] })
    expect(at('head').y - groundY(arena, at('head').x)).toBeGreaterThan(-HEAD_RADIUS * 3)
    const spine = Math.hypot(at('hip').x - at('shoulder').x, at('hip').y - at('shoulder').y)
    expect(spine).toBeCloseTo(Math.hypot(pose.hip.x - pose.shoulder.x, pose.hip.y - pose.shoulder.y), -1)
  })
})
