import type { AchievementDefinition, DayStreakState, WinStreakState } from '@tastic/achievements'
import { DEFAULT_DAY_STREAK, DEFAULT_WIN_STREAK, tieredFamily } from '@tastic/achievements'

export interface SeatRecord {
  played: number
  p1Wins: number
  p2Wins: number
}

export interface ShotTally {
  fired: number
  head: number
  torso: number
  arm: number
  leg: number
  pin: number
}

export const DEFAULT_SEAT_RECORD: SeatRecord = { played: 0, p1Wins: 0, p2Wins: 0 }
export const DEFAULT_SHOT_TALLY: ShotTally = { fired: 0, head: 0, torso: 0, arm: 0, leg: 0, pin: 0 }

// Self-referential so `profiles` can hold one full ArcheryStats-shaped bucket per linked profile —
// @tastic/achievements' `profileViews` option expects exactly `Record<string, TStats>`, so a
// profile's own bucket has the same shape as the device-wide totals (its own `profiles` left
// empty; we never nest more than one level deep in practice). Mirrors HexFleet's HexFleetStats.
export interface ArcheryStats {
  matches: SeatRecord
  shots: ShotTally
  winStreak: WinStreakState
  dayStreak: DayStreakState
  bestTurnsToWin: number | null
  profiles: Record<string, ArcheryStats>
}

export const DEFAULT_ARCHERY_STATS: ArcheryStats = {
  matches: DEFAULT_SEAT_RECORD,
  shots: DEFAULT_SHOT_TALLY,
  winStreak: DEFAULT_WIN_STREAK,
  dayStreak: DEFAULT_DAY_STREAK,
  bestTurnsToWin: null,
  profiles: {}
}

// A modest starting catalog — expandable, not meant to be exhaustive.
export const ACHIEVEMENT_CATALOG: AchievementDefinition<ArcheryStats>[] = [
  {
    id: 'first_duel',
    title: 'First Duel',
    description: 'Play your first duel',
    tier: 'bronze',
    icon: 'bow-arrow',
    scope: 'device',
    isUnlocked: (stats) => stats.matches.played >= 1
  },
  {
    id: 'quick_draw',
    title: 'Quick Draw',
    description: 'Win a duel in 2 turns or fewer',
    tier: 'gold',
    icon: 'flash',
    scope: 'profile',
    isUnlocked: (stats) => stats.bestTurnsToWin !== null && stats.bestTurnsToWin <= 2
  },
  ...tieredFamily<ArcheryStats>({
    id: 'matches_played',
    titles: { bronze: 'Novice Archer', silver: 'Seasoned Archer', gold: 'Master Archer' },
    description: (n) => `Play ${n} total duels`,
    icon: 'bow-arrow',
    thresholds: { bronze: 10, silver: 50, gold: 200 },
    value: (stats) => stats.matches.played,
    scope: 'device'
  }),
  ...tieredFamily<ArcheryStats>({
    id: 'total_wins',
    titles: { bronze: 'Sharpshooter', silver: 'Marksman', gold: 'Grandmaster' },
    description: (n) => `Win ${n} total duels`,
    icon: 'trophy',
    thresholds: { bronze: 10, silver: 50, gold: 200 },
    value: (stats) => stats.matches.p1Wins + stats.matches.p2Wins,
    scope: 'device'
  }),
  ...tieredFamily<ArcheryStats>({
    id: 'headshots',
    titles: { bronze: 'Headhunter', silver: 'Skullcracker', gold: 'Decapitator' },
    description: (n) => `Land ${n} headshots`,
    icon: 'account-alert',
    thresholds: { bronze: 5, silver: 25, gold: 100 },
    value: (stats) => stats.shots.head,
    scope: 'profile'
  }),
  ...tieredFamily<ArcheryStats>({
    id: 'pins',
    titles: { bronze: 'Pinned Down', silver: 'Nailed It', gold: 'Immobilizer' },
    description: (n) => `Pin an opponent's foot ${n} times`,
    icon: 'map-marker',
    thresholds: { bronze: 1, silver: 10, gold: 30 },
    value: (stats) => stats.shots.pin,
    scope: 'profile'
  }),
  ...tieredFamily<ArcheryStats>({
    id: 'win_streak',
    titles: { bronze: 'On a Roll', silver: 'Hot Streak', gold: 'Unstoppable' },
    description: (n) => `Win ${n} duels in a row`,
    icon: 'fire',
    thresholds: { bronze: 3, silver: 5, gold: 10 },
    value: (stats) => stats.winStreak.bestWinStreak,
    scope: 'profile'
  }),
  ...tieredFamily<ArcheryStats>({
    id: 'days_played',
    titles: { bronze: 'Regular', silver: 'Dedicated', gold: 'Devoted' },
    description: (n) => `Play ${n} days in a row`,
    icon: 'calendar-check',
    thresholds: { bronze: 3, silver: 14, gold: 30 },
    value: (stats) => stats.dayStreak.bestDayStreak,
    scope: 'profile'
  })
]
