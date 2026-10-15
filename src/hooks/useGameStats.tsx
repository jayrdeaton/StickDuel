import type { UnlockedAchievementsState } from '@tastic/achievements'
import { applyDayPlayed, applyWinStreak, resultFor, useAchievements } from '@tastic/achievements'
import { createContext, ReactNode, useContext } from 'react'

import type { ArcheryStats, ShotTally } from '@/constants/achievements'
import { ACHIEVEMENT_CATALOG, DEFAULT_ARCHERY_STATS } from '@/constants/achievements'
import { achievementsActions } from '@/redux/achievementsSlice'
import type { RootState } from '@/redux/store'
import { PlayerId, PlayerState, ShotRecord } from '@/types'

interface RecordMatchInput {
  winner: PlayerId | null
  players: Record<PlayerId, PlayerState>
  shotLog: ShotRecord[]
  turnNumber: number
}

interface GameStatsContextValue {
  stats: ArcheryStats
  unlockedAchievements: UnlockedAchievementsState
  recordMatch: (input: RecordMatchInput) => void
  resetAll: () => void
  removeProfileStats: (profileId: string) => void
}

const GameStatsContext = createContext<GameStatsContextValue | null>(null)

function tallyShots(shots: ShotRecord[], base: ShotTally): ShotTally {
  return shots.reduce(
    (acc, shot) => ({
      fired: acc.fired + 1,
      head: acc.head + (shot.outcome === 'hit-head' ? 1 : 0),
      torso: acc.torso + (shot.outcome === 'hit-torso' ? 1 : 0),
      arm: acc.arm + (shot.outcome === 'hit-arm' ? 1 : 0),
      leg: acc.leg + (shot.outcome === 'hit-leg' ? 1 : 0),
      pin: acc.pin + (shot.outcome === 'hit-foot-pin' ? 1 : 0)
    }),
    base
  )
}

export function GameStatsProvider({ children }: { children: ReactNode }) {
  const { stats, unlockedAchievements, recordOutcome, resetAll, removeProfile } = useAchievements<ArcheryStats, RootState>({
    catalog: ACHIEVEMENT_CATALOG,
    select: (state) => state.achievements,
    actions: achievementsActions,
    profileViews: (s) => s.profiles
  })

  function recordMatch({ winner, players, shotLog, turnNumber }: RecordMatchInput) {
    recordOutcome((prev) => {
      const decisive = winner !== null
      const next: ArcheryStats = {
        ...prev,
        matches: {
          played: prev.matches.played + 1,
          p1Wins: prev.matches.p1Wins + (winner === 'p1' ? 1 : 0),
          p2Wins: prev.matches.p2Wins + (winner === 'p2' ? 1 : 0)
        },
        shots: tallyShots(shotLog, prev.shots),
        winStreak: applyWinStreak(prev.winStreak, decisive ? 'win' : 'draw'),
        dayStreak: applyDayPlayed(prev.dayStreak),
        bestTurnsToWin: decisive ? (prev.bestTurnsToWin === null ? turnNumber : Math.min(prev.bestTurnsToWin, turnNumber)) : prev.bestTurnsToWin,
        profiles: { ...prev.profiles }
      }

      // Only seats holding a real linked profile get profile-scoped credit - a guest seat only
      // ever contributes to the device-wide totals above.
      for (const seat of ['p1', 'p2'] as const) {
        const profileId = players[seat].profileId
        if (!profileId) continue

        const result = resultFor(winner, seat)
        const seatShots = shotLog.filter((shot) => shot.playerId === seat)
        const profileStats = next.profiles[profileId] ?? DEFAULT_ARCHERY_STATS
        next.profiles[profileId] = {
          ...profileStats,
          matches: {
            played: profileStats.matches.played + 1,
            p1Wins: profileStats.matches.p1Wins + (seat === 'p1' && result === 'win' ? 1 : 0),
            p2Wins: profileStats.matches.p2Wins + (seat === 'p2' && result === 'win' ? 1 : 0)
          },
          shots: tallyShots(seatShots, profileStats.shots),
          winStreak: applyWinStreak(profileStats.winStreak, result),
          dayStreak: applyDayPlayed(profileStats.dayStreak),
          bestTurnsToWin: result === 'win' ? (profileStats.bestTurnsToWin === null ? turnNumber : Math.min(profileStats.bestTurnsToWin, turnNumber)) : profileStats.bestTurnsToWin
        }
      }

      return next
    })
  }

  return <GameStatsContext.Provider value={{ stats, unlockedAchievements, recordMatch, resetAll, removeProfileStats: removeProfile }}>{children}</GameStatsContext.Provider>
}

export function useGameStats() {
  const ctx = useContext(GameStatsContext)
  if (!ctx) throw new Error('useGameStats must be used within GameStatsProvider')
  return ctx
}
