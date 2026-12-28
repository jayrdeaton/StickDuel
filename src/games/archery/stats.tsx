import { type AchievementDefinition, applyDayPlayed, applyResult, applyResultToBucket, applyWinStreak, type DayStreakState, DEFAULT_DAY_STREAK, DEFAULT_OUTCOME_RECORD, DEFAULT_WIN_STREAK, getAchievementCatalogRows, type OutcomeRecord, tieredFamily, type WinStreakState } from '@tastic/achievements'
import { AchievementCatalogSection, ActivityStatSection, StatRow, StatSection } from '@tastic/hud'
import { createGameStats, type Seat } from '@tastic/shell'
import { useCallback } from 'react'

import { STEP_LENGTH } from './engine/constants'
import { hits, otherSeat } from './engine/flight'
import type { CpuLevel, Shot } from './engine/types'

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

interface Totals extends DayStreakState, Marksman {
  vsCpu: OutcomeRecord & WinStreakState & { byDifficulty: Record<CpuLevel, OutcomeRecord> }
  // Matches between two people. One player's own: theirs won and lost. Everyone's: a win for each match.
  friends: { played: number; wins: number }
  // Matches won without losing a round, in a match of more than one
  shutouts: number
}
export interface Stats extends Totals {
  profiles: Record<string, Totals>
}

const NO_SHOTS: Marksman = { shots: 0, hits: 0, headshots: 0, pins: 0, longest: 0, firstArrows: 0 }
const emptyTotals = (): Totals => ({
  ...DEFAULT_DAY_STREAK,
  ...NO_SHOTS,
  vsCpu: { ...DEFAULT_OUTCOME_RECORD, ...DEFAULT_WIN_STREAK, byDifficulty: { easy: { ...DEFAULT_OUTCOME_RECORD }, normal: { ...DEFAULT_OUTCOME_RECORD }, hard: { ...DEFAULT_OUTCOME_RECORD } } },
  friends: { played: 0, wins: 0 },
  shutouts: 0
})
export const DEFAULT_STATS: Stats = { ...emptyTotals(), profiles: {} }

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
export const noShots = (): Record<Seat, Marksman> => ({ 1: { ...NO_SHOTS }, 2: { ...NO_SHOTS } })

const addShots = (a: Marksman, b: Marksman): Marksman => ({ shots: a.shots + b.shots, hits: a.hits + b.hits, headshots: a.headshots + b.headshots, pins: a.pins + b.pins, longest: Math.max(a.longest, b.longest), firstArrows: a.firstArrows + b.firstArrows })

export interface MatchResult {
  winner: Seat
  scores: Record<Seat, number>
  // Null between two people
  cpu: CpuLevel | null
  shots: Record<Seat, Marksman>
}

function addMatch<T extends Totals>(before: T, seats: readonly Seat[], match: MatchResult, now: Date): T {
  const { winner, cpu, scores } = match
  const won = seats.includes(winner)
  const vsCpu = cpu ? { ...applyResult(before.vsCpu, won ? 'win' : 'loss'), ...applyWinStreak(before.vsCpu, won ? 'win' : 'loss'), byDifficulty: applyResultToBucket(before.vsCpu.byDifficulty, cpu, won ? 'win' : 'loss') as Totals['vsCpu']['byDifficulty'] } : before.vsCpu
  return {
    ...before,
    ...seats.reduce((shots, seat) => addShots(shots, match.shots[seat]), before as Marksman),
    ...applyDayPlayed(before, now),
    vsCpu,
    friends: cpu ? before.friends : { played: before.friends.played + 1, wins: before.friends.wins + (won ? 1 : 0) },
    shutouts: before.shutouts + (won && scores[winner] > 1 && scores[otherSeat(winner)] === 0 ? 1 : 0)
  }
}

/** A finished match, into everyone's totals and those of each profile that played it */
export function recordMatch(before: Stats, match: MatchResult, profileIds: Partial<Record<Seat, string>>, now: Date = new Date()): Stats {
  const people: Seat[] = match.cpu ? [1] : [1, 2]
  const profiles = { ...before.profiles }
  for (const seat of people) {
    const id = profileIds[seat]
    if (id) profiles[id] = addMatch(profiles[id] ?? emptyTotals(), [seat], match, now)
  }
  return { ...addMatch(before, people, match, now), profiles }
}

const wins = (stats: Stats) => stats.vsCpu.wins + stats.friends.wins
const played = (stats: Stats) => stats.vsCpu.played + stats.friends.played

const catalog: AchievementDefinition<Stats>[] = [
  { id: 'first_match', title: 'First Flight', description: 'Finish your first match.', tier: 'bronze', icon: 'bow-arrow', isUnlocked: (stats) => played(stats) >= 1 },
  { id: 'first_arrow', title: 'One Arrow', description: 'Win a round with your first arrow.', tier: 'silver', icon: 'arrow-projectile', isUnlocked: (stats) => stats.firstArrows >= 1 },
  { id: 'first_pin', title: 'Stay Put', description: "Pin an opponent's foot to the ground.", tier: 'bronze', icon: 'pin', isUnlocked: (stats) => stats.pins >= 1 },
  { id: 'shutout', title: 'Untouched', description: 'Win a match without losing a round.', tier: 'silver', icon: 'shield-star', isUnlocked: (stats) => stats.shutouts >= 1 },
  { id: 'beat_easy', title: 'Apprentice', description: 'Beat the CPU on Easy.', tier: 'bronze', icon: 'robot-happy', isUnlocked: (stats) => stats.vsCpu.byDifficulty.easy.wins >= 1 },
  { id: 'beat_normal', title: 'Archer', description: 'Beat the CPU on Medium.', tier: 'silver', icon: 'robot', isUnlocked: (stats) => stats.vsCpu.byDifficulty.normal.wins >= 1 },
  { id: 'beat_hard', title: 'Master Archer', description: 'Beat the CPU on Hard.', tier: 'gold', icon: 'robot-angry', isUnlocked: (stats) => stats.vsCpu.byDifficulty.hard.wins >= 1 },
  ...tieredFamily<Stats>({ id: 'wins', titles: { bronze: 'Duelist', silver: 'Champion', gold: 'Legend' }, description: (n) => `Win ${n} matches.`, icon: 'trophy', thresholds: { bronze: 5, silver: 25, gold: 100 }, value: wins }),
  ...tieredFamily<Stats>({ id: 'headshots', titles: { bronze: 'Sharp Eye', silver: 'Hawk Eye', gold: 'Eagle Eye' }, description: (n) => `Land ${n} headshots.`, icon: 'target-account', thresholds: { bronze: 5, silver: 50, gold: 200 }, value: (stats) => stats.headshots }),
  ...tieredFamily<Stats>({ id: 'cpu_streak', titles: { bronze: 'On a Roll', silver: 'Hot Streak', gold: 'Unstoppable' }, description: (n) => `Win ${n} matches in a row against the CPU.`, icon: 'fire', thresholds: { bronze: 3, silver: 5, gold: 10 }, value: (stats) => stats.vsCpu.bestWinStreak }),
  ...tieredFamily<Stats>({ id: 'long_shot', titles: { bronze: 'Long Shot', silver: 'Longer Shot', gold: 'Longest Shot' }, description: (n) => `Hit an opponent ${n} steps away.`, icon: 'map-marker-distance', thresholds: { bronze: 80, silver: 100, gold: 115 }, value: (stats) => stats.longest })
]

function isValidStats(value: unknown): value is Stats {
  const stats = value as Stats | null
  return !!stats && typeof stats === 'object' && typeof stats.shots === 'number' && typeof stats.vsCpu?.byDifficulty?.hard?.wins === 'number' && typeof stats.friends?.played === 'number' && !!stats.profiles && typeof stats.profiles === 'object'
}

const viewOf = (totals: Totals): Stats => ({ ...totals, profiles: {} })
const gameStats = createGameStats<Stats, Totals>({ key: 'archeryAchievements', defaultStats: DEFAULT_STATS, isValidStats, catalog, getProfileStatsView: viewOf })

function useView(profileId: string | null) {
  const { stats, unlockedAchievements } = gameStats.useStats()
  return { stats, unlockedAchievements, view: profileId ? viewOf(stats.profiles[profileId] ?? emptyTotals()) : stats }
}

function StatsSections({ profileId }: { profileId: string | null }) {
  const { view } = useView(profileId)
  const { vsCpu, friends } = view
  const share = view.shots > 0 ? `${Math.round((view.hits / view.shots) * 100)}%` : '0%'
  return (
    <>
      <StatSection label='MATCHES'>
        <StatRow label='Played' value={String(played(view))} />
        <StatRow label='Won' value={String(wins(view))} />
        <StatRow label='Between Friends' value={String(friends.played)} />
      </StatSection>
      <StatSection label='VS CPU (W-L)'>
        {(['easy', 'normal', 'hard'] as const).map((level) => (
          <StatRow key={level} label={{ easy: 'Easy', normal: 'Medium', hard: 'Hard' }[level]} value={`${vsCpu.byDifficulty[level].wins}-${vsCpu.byDifficulty[level].losses}`} />
        ))}
        <StatRow label='Best Streak' value={String(vsCpu.bestWinStreak)} />
      </StatSection>
      <StatSection label='ARROWS'>
        <StatRow label='Shot' value={String(view.shots)} />
        <StatRow label='On Target' value={share} />
        <StatRow label='Headshots' value={String(view.headshots)} />
        <StatRow label='Pins' value={String(view.pins)} />
        <StatRow label='Longest Hit' value={`${view.longest} ${view.longest === 1 ? 'step' : 'steps'}`} />
      </StatSection>
      <ActivityStatSection stats={view} />
    </>
  )
}

function AchievementList({ profileId }: { profileId: string | null }) {
  const { stats, unlockedAchievements, view } = useView(profileId)
  return <AchievementCatalogSection rows={getAchievementCatalogRows(catalog, stats, view, unlockedAchievements, profileId)} />
}

function useRecordMatch() {
  const { record } = gameStats.useStats()
  return useCallback((match: MatchResult, profileIds: Partial<Record<Seat, string>>) => record((before) => recordMatch(before, match, profileIds), profileIds), [record])
}

// Archery's stats and achievements, under archeryAchievements.
export const archeryStats = { reducers: { archeryAchievements: gameStats.reducer }, actions: gameStats.actions, Provider: gameStats.Provider, StatsSections, AchievementList, useRecordMatch }
