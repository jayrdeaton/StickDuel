import { clash } from '../engine/pass'
import type { Height, Rider } from '../engine/types'
import { countPass, joustStats, noPasses } from '../stats'

const rider = (shield: Height, lance?: Height, at = 1): Rider => ({ shield, shieldAt: -1, lance: lance ? { height: lance, at } : null })

it('counts a pass for each rider: who fell, how late, and what was blocked', () => {
  const met = clash({ 1: rider('middle', 'high', 3.5), 2: rider('low', 'middle') }, 'canter')
  expect(countPass(noPasses()[1], met, 1)).toEqual({ passes: 1, unhorsed: 1, sharp: 1, blocks: 1, both: 0 })
  expect(countPass(noPasses()[2], met, 2)).toEqual({ passes: 1, unhorsed: 0, sharp: 0, blocks: 0, both: 0 })
  const both = clash({ 1: rider('low', 'high'), 2: rider('low', 'high') }, 'canter')
  expect(countPass(noPasses()[1], both, 1)).toMatchObject({ unhorsed: 1, both: 1 })
})

it("leaves the CPU's passes out of everyone's totals", () => {
  const counts = noPasses()
  counts[1].unhorsed = 2
  counts[2].unhorsed = 5
  const after = joustStats.recordMatch(joustStats.defaultStats, { winner: 1, scores: { 1: 2, 2: 0 }, cpu: 'hard', counts }, { 1: 'ann' })
  expect(after).toMatchObject({ unhorsed: 2, shutouts: 1, vsCpu: { wins: 1, byDifficulty: { hard: { wins: 1 } } }, profiles: { ann: { unhorsed: 2 } } })
})
