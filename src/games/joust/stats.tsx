import { type AchievementDefinition, tieredFamily } from '@tastic/achievements'
import { StatRow, StatSection } from '@tastic/hud'
import type { Seat } from '@tastic/shell'

import { createDuelStats, duelAchievements, type DuelResult, type DuelStats, played } from '../shared/duelStats'
import { otherSeat } from '../shared/seats'
import type { Clash } from './engine/types'

// Passes by a person, never the CPU's
interface Knight {
  passes: number
  // Riders put on the ground, those with a last second strike, and lances stopped by a shield
  unhorsed: number
  sharp: number
  blocks: number
  // Passes that put both riders on the ground
  both: number
}
export type MatchResult = DuelResult<Knight>

const NOTHING: Knight = { passes: 0, unhorsed: 0, sharp: 0, blocks: 0, both: 0 }
export const noPasses = (): Record<Seat, Knight> => ({ 1: { ...NOTHING }, 2: { ...NOTHING } })

/** One pass as it counts for one rider */
export function countPass(before: Knight, { blows, down }: Clash, seat: Seat): Knight {
  const felled = down.includes(otherSeat(seat))
  return {
    passes: before.passes + 1,
    unhorsed: before.unhorsed + (felled ? 1 : 0),
    sharp: before.sharp + (felled && blows[seat].sharp ? 1 : 0),
    blocks: before.blocks + (blows[otherSeat(seat)].verdict === 'blocked' ? 1 : 0),
    both: before.both + (down.length === 2 ? 1 : 0)
  }
}

type Stats = DuelStats<Knight>
const catalog: AchievementDefinition<Stats>[] = [
  { id: 'first_match', title: 'First Tilt', description: 'Finish your first match.', tier: 'bronze', icon: 'horse-variant', isUnlocked: (stats) => played(stats) >= 1 },
  { id: 'first_sharp', title: 'Last Second', description: 'Unhorse a rider with a last second strike.', tier: 'silver', icon: 'timer-sand', isUnlocked: (stats) => stats.sharp >= 1 },
  { id: 'both_down', title: 'Down Together', description: 'Unhorse each other in one pass.', tier: 'bronze', icon: 'arrow-collapse-down', isUnlocked: (stats) => stats.both >= 1 },
  ...duelAchievements<Stats>({ easy: 'Squire', normal: 'Knight', hard: 'Black Knight', wins: ['Challenger', 'Champion', 'Legend'] }),
  ...tieredFamily<Stats>({ id: 'unhorsed', titles: { bronze: 'Mind Your Step', silver: 'Ground Work', gold: 'Clean Sweep' }, description: (n) => `Unhorse ${n} riders.`, icon: 'horseshoe', thresholds: { bronze: 10, silver: 50, gold: 200 }, value: (stats) => stats.unhorsed }),
  ...tieredFamily<Stats>({ id: 'blocks', titles: { bronze: 'Shield Up', silver: 'Shield Wall', gold: 'Unbreakable' }, description: (n) => `Block ${n} lances.`, icon: 'shield', thresholds: { bronze: 10, silver: 50, gold: 200 }, value: (stats) => stats.blocks })
]

function Passes({ counts }: { counts: Knight }) {
  const { passes, unhorsed, sharp, blocks, both } = counts
  return (
    <StatSection label='PASSES'>
      <StatRow label='Ridden' value={String(passes)} />
      <StatRow label='Unhorsed' value={String(unhorsed)} />
      <StatRow label='Last Second' value={String(sharp)} />
      <StatRow label='Blocked' value={String(blocks)} />
      <StatRow label='Both Down' value={String(both)} />
    </StatSection>
  )
}

const add = (a: Knight, b: Knight): Knight => ({ passes: a.passes + b.passes, unhorsed: a.unhorsed + b.unhorsed, sharp: a.sharp + b.sharp, blocks: a.blocks + b.blocks, both: a.both + b.both })

// Joust's stats and achievements, under joustAchievements.
export const joustStats = createDuelStats({ key: 'joustAchievements', none: NOTHING, add, catalog, Section: Passes })
