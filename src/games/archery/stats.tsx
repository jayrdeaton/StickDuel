import { type AchievementDefinition, tieredFamily } from '@tastic/achievements'
import { StatRow, StatSection } from '@tastic/hud'
import type { Seat } from '@tastic/shell'

import { createDuelStats, duelAchievements, type DuelResult, type DuelStats, played } from '../shared/duelStats'
import { STEP_LENGTH } from './engine/constants'
import { hits } from './engine/flight'
import type { Shot } from './engine/types'

// Shots by a person, never the CPU's
interface Marksman {
  shots: number
  hits: number
  headshots: number
  pins: number
  // The furthest hit, in steps
  longest: number
  // Rounds won with the first arrow
  firstArrows: number
}
export type MatchResult = DuelResult<Marksman>

const NO_SHOTS: Marksman = { shots: 0, hits: 0, headshots: 0, pins: 0, longest: 0, firstArrows: 0 }
export const noShots = (): Record<Seat, Marksman> => ({ 1: { ...NO_SHOTS }, 2: { ...NO_SHOTS } })

/** One shot as it counts: how far, what it hit, and whether it won the round with its archer's first arrow */
export function countShot(before: Marksman, shot: Shot, won: boolean, firstArrow: boolean): Marksman {
  const hit = hits(shot.outcome)
  return {
    shots: before.shots + 1,
    hits: before.hits + (hit ? 1 : 0),
    headshots: before.headshots + (shot.outcome === 'head' ? 1 : 0),
    pins: before.pins + (shot.outcome === 'pin' ? 1 : 0),
    longest: Math.max(before.longest, hit ? Math.round(Math.abs(shot.end.x - shot.origin.x) / STEP_LENGTH) : 0),
    firstArrows: before.firstArrows + (won && firstArrow ? 1 : 0)
  }
}

type Stats = DuelStats<Marksman>
const catalog: AchievementDefinition<Stats>[] = [
  { id: 'first_match', title: 'First Flight', description: 'Finish your first match.', tier: 'bronze', icon: 'bow-arrow', isUnlocked: (stats) => played(stats) >= 1 },
  { id: 'first_arrow', title: 'One Arrow', description: 'Win a round with your first arrow.', tier: 'silver', icon: 'arrow-projectile', isUnlocked: (stats) => stats.firstArrows >= 1 },
  { id: 'first_pin', title: 'Stay Put', description: "Pin an opponent's foot to the ground.", tier: 'bronze', icon: 'pin', isUnlocked: (stats) => stats.pins >= 1 },
  ...duelAchievements<Stats>({ easy: 'Apprentice', normal: 'Archer', hard: 'Master Archer', wins: ['Duelist', 'Champion', 'Legend'] }),
  ...tieredFamily<Stats>({ id: 'headshots', titles: { bronze: 'Sharp Eye', silver: 'Hawk Eye', gold: 'Eagle Eye' }, description: (n) => `Land ${n} headshots.`, icon: 'target-account', thresholds: { bronze: 5, silver: 50, gold: 200 }, value: (stats) => stats.headshots }),
  ...tieredFamily<Stats>({ id: 'long_shot', titles: { bronze: 'Long Shot', silver: 'Longer Shot', gold: 'Longest Shot' }, description: (n) => `Hit an opponent ${n} steps away.`, icon: 'map-marker-distance', thresholds: { bronze: 80, silver: 100, gold: 115 }, value: (stats) => stats.longest })
]

function Arrows({ counts }: { counts: Marksman }) {
  const { shots, hits, headshots, pins, longest } = counts
  return (
    <StatSection label='ARROWS'>
      <StatRow label='Shot' value={String(shots)} />
      <StatRow label='On Target' value={`${shots > 0 ? Math.round((hits / shots) * 100) : 0}%`} />
      <StatRow label='Headshots' value={String(headshots)} />
      <StatRow label='Pins' value={String(pins)} />
      <StatRow label='Longest Hit' value={`${longest} ${longest === 1 ? 'step' : 'steps'}`} />
    </StatSection>
  )
}

const add = (a: Marksman, b: Marksman): Marksman => ({ shots: a.shots + b.shots, hits: a.hits + b.hits, headshots: a.headshots + b.headshots, pins: a.pins + b.pins, longest: Math.max(a.longest, b.longest), firstArrows: a.firstArrows + b.firstArrows })

// Archery's stats and achievements, under archeryAchievements.
export const archeryStats = createDuelStats({ key: 'archeryAchievements', none: NO_SHOTS, add, catalog, Section: Arrows })
