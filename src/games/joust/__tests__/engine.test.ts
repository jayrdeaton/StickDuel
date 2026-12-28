import { HEIGHTS, LANCE_S, PACES, REACH, SHIELD_S } from '../engine/constants'
import { unhorse } from '../engine/fall'
import { clash, freshRiders, lastMoment, lowerLance, moveShield, sharpFrom, short } from '../engine/pass'
import { HEAD_RADIUS, heightY, riderPose } from '../engine/pose'
import type { Height, Pace, Rider, Riders } from '../engine/types'

const PACE: Pace = 'canter'
const rider = (shield: Height, lance?: Height, at = 1): Rider => ({ shield, shieldAt: -1, lance: lance ? { height: lance, at } : null })
const meet = (one: Rider, two: Rider) => clash({ 1: one, 2: two }, PACE)

describe('a clash', () => {
  it('goes to the only lance to get past a shield', () => {
    expect(meet(rider('middle', 'high'), rider('low', 'middle'))).toMatchObject({ winner: 1, down: [2], blows: { 1: { verdict: 'hit' }, 2: { verdict: 'blocked' } } })
    expect(meet(rider('high', 'low'), rider('low', 'middle'))).toMatchObject({ winner: 2, down: [1] })
  })

  it('goes to the higher of two hits, and to a sharp one over the height above', () => {
    expect(meet(rider('low', 'high'), rider('low', 'middle')).winner).toBe(1)
    expect(meet(rider('low', 'high'), rider('low', 'middle', sharpFrom(PACE) + 0.1)).winner).toBe(2)
    expect(meet(rider('middle', 'high'), rider('middle', 'low', sharpFrom(PACE) + 0.1)).winner).toBe(1)
  })

  it('takes both down where they hit alike, and neither where nothing lands', () => {
    expect(meet(rider('low', 'high'), rider('low', 'high'))).toMatchObject({ winner: null, down: [1, 2] })
    expect(meet(rider('high', 'high'), rider('high', 'high'))).toMatchObject({ winner: null, down: [] })
    expect(meet(rider('low'), rider('low'))).toMatchObject({ winner: null, down: [], blows: { 1: { verdict: 'up' } } })
  })

  it('counts a lance only once it is down', () => {
    expect(meet(rider('low', 'high', lastMoment(PACE)), rider('low')).blows[1]).toMatchObject({ verdict: 'hit', sharp: true })
    expect(meet(rider('low', 'high', lastMoment(PACE) + 0.01), rider('low')).blows[1].verdict).toBe('late')
  })

  it('counts a shield only once it has got there, and not where it left either', () => {
    const { seconds } = PACES[PACE]
    const lance = rider('low', 'high')
    expect(meet(lance, moveShield(rider('low'), 'high', seconds - SHIELD_S)).blows[1].verdict).toBe('blocked')
    expect(meet(lance, moveShield(rider('low'), 'high', seconds - SHIELD_S + 0.01)).blows[1].verdict).toBe('hit')
    expect(meet(lance, moveShield(rider('high'), 'low', seconds - SHIELD_S + 0.01)).blows[1].verdict).toBe('hit')
  })

  it('leaves a strike as late as it can be with no time to be seen and blocked', () => {
    // A quick person needs about a quarter of a second to see it
    expect(LANCE_S).toBeLessThan(0.25 + SHIELD_S)
  })
})

it('lowers a lance once, and keeps the shields for the next pass', () => {
  const lowered = lowerLance(rider('low'), 'high', 1)
  expect(lowerLance(lowered, 'low', 2)).toBe(lowered)
  const next: Riders = freshRiders({ 1: lowered, 2: rider('high') })
  expect(next[1]).toMatchObject({ shield: 'low', lance: null })
  expect(next[2].shield).toBe('high')
})

it.each(['trot', 'canter', 'gallop'] as const)('brings them together on time at a %s', (pace) => {
  const { seconds } = PACES[pace]
  expect(short(pace, seconds)).toBeCloseTo(REACH)
  let before = short(pace, 0)
  // Well out of each other's reach to begin with, and always closing
  expect(before).toBeGreaterThan(900)
  for (let t = 0.05; t < seconds + 2; t += 0.05) {
    expect(short(pace, t)).toBeLessThan(before)
    before = short(pace, t)
  }
})

it('lands the point of a lowered lance on the other rider, at the height it was aimed', () => {
  HEIGHTS.forEach((_, aim) => {
    const { tip } = riderPose({ facing: 1, shield: 1, lance: 1, aim, lift: 0 })
    expect(Math.abs(tip.y - heightY(aim))).toBeLessThan(4)
    // Their body is REACH the other side of the middle, or a shield's reach nearer
    const past = tip.x - REACH * 2
    expect(past).toBeLessThan(HEAD_RADIUS)
    expect(past).toBeGreaterThan(-25)
  })
})

it.each([1, 2] as const)('drops rider %i backward onto the ground', (seat) => {
  for (const height of HEIGHTS) {
    const frames = unhorse(seat, height, true)
    const last = frames[frames.length - 1]
    expect(last.every(Number.isFinite)).toBe(true)
    for (let i = 1; i < last.length; i += 2) expect(last[i]).toBeGreaterThan(-45)
    const side = seat === 1 ? -1 : 1
    expect(last[0] * side).toBeGreaterThan(REACH)
    // Still in the window of a phone, whose view is about 350 wide
    expect(Math.abs(last[0])).toBeLessThan(165)
  }
})
