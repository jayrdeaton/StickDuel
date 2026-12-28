import type { Seat } from '@tastic/shell'

import { otherSeat } from '../../shared/seats'
import { PACES } from '../engine/constants'
import { aimLance, answerLance, planPass } from '../engine/cpu'
import { clash, freshRiders, lowerLance, moveShield } from '../engine/pass'
import type { CpuLevel, Pace, Riders } from '../engine/types'

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

describe('the CPU', () => {
  // One pass between two levels, each answering the other as the match does
  const ride = (levels: Record<Seat, CpuLevel>, pace: Pace, rng: () => number) => {
    let riders: Riders = freshRiders()
    const queue: { at: number; act: (at: number) => void }[] = []
    for (const seat of [1, 2] as const) {
      const other = otherSeat(seat)
      const plan = planPass(levels[seat], pace, rng)
      for (const { at, height } of plan.shields) queue.push({ at, act: (at) => (riders = { ...riders, [seat]: moveShield(riders[seat], height, at) }) })
      queue.push({
        at: plan.lanceAt,
        act: (at) => {
          const height = aimLance(levels[seat], riders[other].shield, rng)
          riders = { ...riders, [seat]: lowerLance(riders[seat], height, at) }
          const answer = answerLance(levels[other], rng)
          if (answer !== null) queue.push({ at: at + answer, act: (at) => (riders = { ...riders, [other]: moveShield(riders[other], height, at) }) })
        }
      })
    }
    while (queue.length > 0) {
      queue.sort((a, b) => a.at - b.at)
      const next = queue.shift()!
      if (next.at < PACES[pace].seconds) next.act(next.at)
    }
    return clash(riders, pace)
  }
  const passes = (one: CpuLevel, two: CpuLevel) => {
    const rng = seeded(7)
    const tally = { 1: 0, 2: 0, none: 0, both: 0 }
    for (let i = 0; i < 1500; i++) {
      const { winner, down } = ride({ 1: one, 2: two }, 'canter', rng)
      tally[winner ?? (down.length > 0 ? 'both' : 'none')]++
    }
    return tally
  }

  it('beats the level below it, and settles most passes', () => {
    for (const [better, worse] of [
      ['normal', 'easy'],
      ['hard', 'normal']
    ] as const) {
      const tally = passes(better, worse)
      if (process.env.BALANCE) process.stdout.write(`${better} v ${worse}: ${JSON.stringify(tally)}\n`)
      expect(tally[1]).toBeGreaterThan(tally[2] * 1.4)
      expect(tally[2]).toBeGreaterThan(75)
      expect(tally.none).toBeLessThan(500)
    }
  })
})
