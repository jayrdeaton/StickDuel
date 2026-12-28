import { type AchievementDefinition, applyDayPlayed, applyResult, applyResultToBucket, applyWinStreak, type DayStreakState, DEFAULT_DAY_STREAK, DEFAULT_OUTCOME_RECORD, DEFAULT_WIN_STREAK, getAchievementCatalogRows, type OutcomeRecord, tieredFamily, type WinStreakState } from '@tastic/achievements'
import { AchievementCatalogSection, ActivityStatSection, StatRow, StatSection } from '@tastic/hud'
import { createGameStats, type Seat } from '@tastic/shell'
import { type ReactNode, useCallback } from 'react'

import { otherSeat } from './seats'

export type CpuLevel = 'easy' | 'normal' | 'hard'

// What every duel counts: the matches. Each game adds its own counts beside them (`Counts`), a person's and never the CPU's.
export interface DuelTotals extends DayStreakState {
  vsCpu: OutcomeRecord & WinStreakState & { byDifficulty: Record<CpuLevel, OutcomeRecord> }
  // Matches between two people. One player's own: theirs won and lost. Everyone's: a win for each match.
  friends: { played: number; wins: number }
  // Matches won without losing a round, in a match of more than one
  shutouts: number
}
export type DuelStats<Counts> = DuelTotals & Counts & { profiles: Record<string, DuelTotals & Counts> }

export interface DuelResult<Counts> {
  winner: Seat
  scores: Record<Seat, number>
  // Null between two people
  cpu: CpuLevel | null
  counts: Record<Seat, Counts>
}

const noRecord = () => ({ ...DEFAULT_OUTCOME_RECORD })
export const wins = (stats: DuelTotals) => stats.vsCpu.wins + stats.friends.wins
export const played = (stats: DuelTotals) => stats.vsCpu.played + stats.friends.played

/** The achievements every duel has, under its own names */
export function duelAchievements<S extends DuelTotals>(names: { easy: string; normal: string; hard: string; wins: [string, string, string] }): AchievementDefinition<S>[] {
  return [
    { id: 'shutout', title: 'Untouched', description: 'Win a match without losing a round.', tier: 'silver', icon: 'shield-star', isUnlocked: (stats) => stats.shutouts >= 1 },
    { id: 'beat_easy', title: names.easy, description: 'Beat the CPU on Easy.', tier: 'bronze', icon: 'robot-happy', isUnlocked: (stats) => stats.vsCpu.byDifficulty.easy.wins >= 1 },
    { id: 'beat_normal', title: names.normal, description: 'Beat the CPU on Medium.', tier: 'silver', icon: 'robot', isUnlocked: (stats) => stats.vsCpu.byDifficulty.normal.wins >= 1 },
    { id: 'beat_hard', title: names.hard, description: 'Beat the CPU on Hard.', tier: 'gold', icon: 'robot-angry', isUnlocked: (stats) => stats.vsCpu.byDifficulty.hard.wins >= 1 },
    ...tieredFamily<S>({ id: 'wins', titles: { bronze: names.wins[0], silver: names.wins[1], gold: names.wins[2] }, description: (n) => `Win ${n} matches.`, icon: 'trophy', thresholds: { bronze: 5, silver: 25, gold: 100 }, value: wins }),
    ...tieredFamily<S>({ id: 'cpu_streak', titles: { bronze: 'On a Roll', silver: 'Hot Streak', gold: 'Unstoppable' }, description: (n) => `Win ${n} matches in a row against the CPU.`, icon: 'fire', thresholds: { bronze: 3, silver: 5, gold: 10 }, value: (stats) => stats.vsCpu.bestWinStreak })
  ]
}

interface DuelStatsOptions<Counts, K extends string> {
  // The saved key, fixed once the app ships
  key: K
  none: Counts
  add: (a: Counts, b: Counts) => Counts
  catalog: AchievementDefinition<DuelStats<Counts>>[]
  // The game's own section, under the matches
  Section: (props: { counts: Counts }) => ReactNode
}

/** A duel's stats screen, achievements and record of each match, from its own counts */
export function createDuelStats<Counts extends object, K extends string>({ key, none, add, catalog, Section }: DuelStatsOptions<Counts, K>) {
  type Totals = DuelTotals & Counts
  type Stats = DuelStats<Counts>
  const countKeys = Object.keys(none) as (keyof Counts)[]
  const countsOf = (from: Counts): Counts => Object.fromEntries(countKeys.map((k) => [k, from[k]])) as Counts
  const emptyTotals = (): Totals => ({ ...DEFAULT_DAY_STREAK, ...none, vsCpu: { ...noRecord(), ...DEFAULT_WIN_STREAK, byDifficulty: { easy: noRecord(), normal: noRecord(), hard: noRecord() } }, friends: { played: 0, wins: 0 }, shutouts: 0 })
  const defaultStats: Stats = { ...emptyTotals(), profiles: {} }

  function addMatch<T extends Totals>(before: T, seats: readonly Seat[], match: DuelResult<Counts>, now: Date): T {
    const { winner, cpu, scores } = match
    const won = seats.includes(winner)
    const outcome = won ? 'win' : 'loss'
    const vsCpu = cpu ? { ...applyResult(before.vsCpu, outcome), ...applyWinStreak(before.vsCpu, outcome), byDifficulty: applyResultToBucket(before.vsCpu.byDifficulty, cpu, outcome) as DuelTotals['vsCpu']['byDifficulty'] } : before.vsCpu
    return {
      ...before,
      ...seats.reduce((counts, seat) => add(counts, match.counts[seat]), countsOf(before)),
      ...applyDayPlayed(before, now),
      vsCpu,
      friends: cpu ? before.friends : { played: before.friends.played + 1, wins: before.friends.wins + (won ? 1 : 0) },
      shutouts: before.shutouts + (won && scores[winner] > 1 && scores[otherSeat(winner)] === 0 ? 1 : 0)
    }
  }

  /** A finished match, into everyone's totals and those of each profile that played it */
  function recordMatch(before: Stats, match: DuelResult<Counts>, profileIds: Partial<Record<Seat, string>>, now: Date = new Date()): Stats {
    const people: Seat[] = match.cpu ? [1] : [1, 2]
    const profiles = { ...before.profiles }
    for (const seat of people) {
      const id = profileIds[seat]
      if (id) profiles[id] = addMatch(profiles[id] ?? emptyTotals(), [seat], match, now)
    }
    return { ...addMatch(before, people, match, now), profiles }
  }

  function isValidStats(value: unknown): value is Stats {
    const stats = value as Stats | null
    return !!stats && typeof stats === 'object' && countKeys.every((k) => typeof stats[k] === 'number') && typeof stats.vsCpu?.byDifficulty?.hard?.wins === 'number' && typeof stats.friends?.played === 'number' && !!stats.profiles && typeof stats.profiles === 'object'
  }

  const viewOf = (totals: Totals): Stats => ({ ...totals, profiles: {} })
  const gameStats = createGameStats<Stats, Totals>({ key, defaultStats, isValidStats, catalog, getProfileStatsView: viewOf })

  function useView(profileId: string | null) {
    const { stats, unlockedAchievements } = gameStats.useStats()
    return { stats, unlockedAchievements, view: profileId ? viewOf(stats.profiles[profileId] ?? emptyTotals()) : stats }
  }

  function StatsSections({ profileId }: { profileId: string | null }) {
    const { view } = useView(profileId)
    const { vsCpu, friends } = view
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
        <Section counts={view} />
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
    return useCallback((match: DuelResult<Counts>, profileIds: Partial<Record<Seat, string>>) => record((before) => recordMatch(before, match, profileIds), profileIds), [record])
  }

  return { reducers: { [key]: gameStats.reducer } as Record<K, typeof gameStats.reducer>, actions: gameStats.actions, Provider: gameStats.Provider, StatsSections, AchievementList, useRecordMatch, recordMatch, defaultStats }
}
