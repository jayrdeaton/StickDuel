import type { Shot } from '../engine/types'
import { archeryStats, countShot, type MatchResult, noShots } from '../stats'

const { recordMatch, defaultStats: DEFAULT_STATS } = archeryStats

const shot = (outcome: Shot['outcome']): Shot => ({ seat: 1, aim: { angle: 0.5, power: 0.8 }, origin: { x: 0, y: -80 }, velocity: { x: 1, y: 1 }, wind: 0, duration: 1, end: { x: 240, y: -50 }, endAngle: 0.5, outcome })
const result = (change: Partial<MatchResult> = {}): MatchResult => ({ winner: 1, scores: { 1: 3, 2: 0 }, cpu: 'hard', counts: noShots(), ...change })

describe('a match, as it counts', () => {
  it('tells a hit from a miss, and measures only hits', () => {
    const missed = countShot(noShots()[1], shot('ground'), false, true)
    expect(missed).toMatchObject({ shots: 1, hits: 0, longest: 0, firstArrows: 0 })
    expect(countShot(missed, shot('head'), true, false)).toMatchObject({ shots: 2, hits: 1, headshots: 1, longest: 8, firstArrows: 0 })
    expect(countShot(missed, shot('torso'), true, true).firstArrows).toBe(1)
  })

  it("leaves out the CPU's shots", () => {
    const counts = { ...noShots(), 2: countShot(noShots()[2], shot('arm'), false, true) }
    expect(recordMatch(DEFAULT_STATS, result({ counts }), {}).shots).toBe(0)
    expect(recordMatch(DEFAULT_STATS, result({ counts, cpu: null }), {}).shots).toBe(1)
  })

  it('counts a loss to the CPU as one, at its level', () => {
    const lost = recordMatch(DEFAULT_STATS, result({ winner: 2, scores: { 1: 0, 2: 3 } }), {})
    expect(lost.vsCpu.byDifficulty.hard).toMatchObject({ wins: 0, losses: 1 })
    expect(lost.shutouts).toBe(0)
  })

  it('gives each of two people their own result', () => {
    const after = recordMatch(DEFAULT_STATS, result({ cpu: null }), { 1: 'ann', 2: 'bo' })
    expect(after.profiles.ann).toMatchObject({ friends: { played: 1, wins: 1 }, shutouts: 1 })
    expect(after.profiles.bo).toMatchObject({ friends: { played: 1, wins: 0 }, shutouts: 0 })
    expect(after.friends).toEqual({ played: 1, wins: 1 })
  })

  it("doesn't call a single round a shutout", () => {
    expect(recordMatch(DEFAULT_STATS, result({ scores: { 1: 1, 2: 0 } }), {}).shutouts).toBe(0)
  })
})
