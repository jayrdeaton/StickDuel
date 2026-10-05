import { getHitZones } from '@/engine/hitZones'
import { PlayerState } from '@/types'

function makePlayer(overrides: Partial<PlayerState>): PlayerState {
  return { id: 'p1', x: 100, facing: 'right', alive: true, isDucking: false, legHitCount: 0, armHit: false, isPinned: false, color: '#000000', profileId: null, ...overrides }
}

describe('getHitZones', () => {
  it('returns one zone each for head, torso, arm, leg', () => {
    const zones = getHitZones(makePlayer({}), 700)
    expect(zones.map((z) => z.zone).sort()).toEqual(['arm', 'head', 'leg', 'torso'])
  })

  it('stacks zones bottom-up: leg above ground, torso above leg, head above torso', () => {
    const zones = getHitZones(makePlayer({}), 700)
    const byZone = Object.fromEntries(zones.map((z) => [z.zone, z.shape]))
    const legShape = byZone.leg as { y: number; height: number }
    const torsoShape = byZone.torso as { y: number; height: number }
    const headShape = byZone.head as { position: { y: number } }

    expect(legShape.y + legShape.height).toBe(700) // legs reach the ground
    expect(torsoShape.y + torsoShape.height).toBeCloseTo(legShape.y, 5) // torso sits directly above legs
    expect(headShape.position.y).toBeLessThan(torsoShape.y) // head is above torso
  })

  it('shrinks arm/leg exposure and compresses torso height while ducking', () => {
    const standing = getHitZones(makePlayer({ isDucking: false }), 700)
    const ducking = getHitZones(makePlayer({ isDucking: true }), 700)

    const standingArm = standing.find((z) => z.zone === 'arm')!.shape as { width: number; height: number }
    const duckingArm = ducking.find((z) => z.zone === 'arm')!.shape as { width: number; height: number }
    expect(duckingArm.width).toBeLessThan(standingArm.width)
    expect(duckingArm.height).toBeLessThan(standingArm.height)

    const standingLeg = standing.find((z) => z.zone === 'leg')!.shape as { height: number }
    const duckingLeg = ducking.find((z) => z.zone === 'leg')!.shape as { height: number }
    expect(duckingLeg.height).toBeLessThan(standingLeg.height)

    const standingTorso = standing.find((z) => z.zone === 'torso')!.shape as { height: number }
    const duckingTorso = ducking.find((z) => z.zone === 'torso')!.shape as { height: number }
    expect(duckingTorso.height).toBeLessThan(standingTorso.height)
  })

  it('offsets the arm zone toward the facing direction', () => {
    const rightFacing = getHitZones(makePlayer({ x: 100, facing: 'right' }), 700).find((z) => z.zone === 'arm')!.shape as { x: number }
    const leftFacing = getHitZones(makePlayer({ x: 100, facing: 'left' }), 700).find((z) => z.zone === 'arm')!.shape as { x: number }

    expect(rightFacing.x).toBeGreaterThan(100)
    expect(leftFacing.x).toBeLessThan(100)
  })
})
