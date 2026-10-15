import { createAchievementsSlice } from '@tastic/achievements'

import type { ArcheryStats } from '@/constants/achievements'
import { DEFAULT_ARCHERY_STATS } from '@/constants/achievements'

// This game's stats and unlocked achievements, persisted with the rest of the store and read and
// written only through hooks/useGameStats.tsx (@tastic/achievements' useAchievements). On rehydrate,
// migrateStats backfills `profiles` onto stats saved without it.
const { actions, reducer } = createAchievementsSlice<ArcheryStats>({
  defaultStats: DEFAULT_ARCHERY_STATS,
  migrateStats: (stored) => ({ ...stored, profiles: stored.profiles ?? {} })
})

export const achievementsActions = actions
export default reducer
