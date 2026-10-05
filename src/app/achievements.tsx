import { useAutoPaperTheme } from '@rific/auto-paper'
import { ACHIEVEMENT_TIER_COLORS, isAchievementUnlocked } from '@tastic/achievements'
import { AchievementRow, BaseStatsScreen, LOCKED_BADGE_COLOR, StatRow, StatSection, usePopoverHost } from '@tastic/hud'
import { ProfilePicker } from '@tastic/profile'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { ACHIEVEMENT_CATALOG, ArcheryStats, DEFAULT_ARCHERY_STATS } from '@/constants/achievements'
import { useGameStats } from '@/hooks/useGameStats'
import { useProfiles } from '@/hooks/useProfiles'

export default function AchievementsScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const theme = useAutoPaperTheme()
  const { profiles } = useProfiles()
  const { stats, unlockedAchievements, resetAll } = useGameStats()
  const host = usePopoverHost()
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null)

  const viewStats: ArcheryStats = selectedProfileId ? (stats.profiles[selectedProfileId] ?? DEFAULT_ARCHERY_STATS) : stats

  return (
    <BaseStatsScreen title='Achievements' onBack={() => router.back()} insets={insets} onReset={resetAll} resetLabel='Reset All Stats' resetConfirmTitle='Reset all stats?' resetConfirmBody='This permanently clears all progress and unlocked achievements. This cannot be undone.'>
      <ProfilePicker idPrefix='achievements' host={host} profiles={profiles} selectedId={selectedProfileId} color={theme.colors.primary} dark={theme.dark} guestLabel='All Archers' nullLabel='All Archers' onSelect={(p) => setSelectedProfileId(p?.id ?? null)} />

      <StatSection label='Overall'>
        <StatRow label='Duels Played' value={String(viewStats.matches.played)} />
        <StatRow label='Duels Won' value={String(viewStats.matches.p1Wins + viewStats.matches.p2Wins)} />
        <StatRow label='Best Win Streak' value={String(viewStats.winStreak.bestWinStreak)} />
        <StatRow label='Fastest Win' value={viewStats.bestTurnsToWin !== null ? `${viewStats.bestTurnsToWin} turn${viewStats.bestTurnsToWin === 1 ? '' : 's'}` : '—'} />
      </StatSection>

      <StatSection label='Shots Landed'>
        <StatRow label='Headshots' value={String(viewStats.shots.head)} />
        <StatRow label='Torso Hits' value={String(viewStats.shots.torso)} />
        <StatRow label='Arm Hits' value={String(viewStats.shots.arm)} />
        <StatRow label='Leg Hits' value={String(viewStats.shots.leg)} />
        <StatRow label='Foot Pins' value={String(viewStats.shots.pin)} />
      </StatSection>

      <StatSection label='All Achievements'>
        {ACHIEVEMENT_CATALOG.map((a) => {
          // Device-scoped achievements are always checked at the device level regardless of the
          // profile filter; profile-scoped ones only have a meaningful unlock state for a
          // specifically selected profile (there's no coherent "device-wide" reading of them).
          const scopeProfileId = a.scope === 'profile' ? selectedProfileId : null
          const unlocked = isAchievementUnlocked(unlockedAchievements, a.id, scopeProfileId)
          return <AchievementRow key={a.id} icon={a.icon} title={a.title} description={a.description} badgeColor={unlocked ? ACHIEVEMENT_TIER_COLORS[a.tier] : LOCKED_BADGE_COLOR} unlockedLabel={unlocked ? 'Unlocked' : undefined} progress={a.progress?.(viewStats)} />
        })}
      </StatSection>
    </BaseStatsScreen>
  )
}
