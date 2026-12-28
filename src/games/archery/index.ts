import type { GameDefinition } from '@tastic/shell'

import { GameIcon } from './components/GameIcon'
import type { WindChoice } from './engine/types'
import { getGuideSteps, GUIDE_VERSION, guideActions, guideReducer, selectGuideVersionSeen } from './guide'
import PlayScreen from './PlayScreen'
import { playerSettings } from './settings'
import { archeryStats } from './stats'
import { useLoadout } from './useLoadout'

interface GuideInput {
  wind: WindChoice
}

// Archery, the app's one game. Its id and its store keys (archerySettings, archeryControls, archeryAchievements,
// archeryGuide) are fixed once the app ships.
export const archery: GameDefinition = {
  id: 'archery',
  title: 'Duel',
  blurb: 'Read the wind, draw, and make one arrow count.',
  icon: GameIcon,
  seatTwo: ['cpu', 'person'],
  // Two people take turns on one upright screen
  passedAround: true,
  reducers: { ...playerSettings.reducers, ...archeryStats.reducers, archeryGuide: guideReducer },
  Provider: archeryStats.Provider,
  useLoadout,
  PlayScreen,
  StatsSections: archeryStats.StatsSections,
  AchievementList: archeryStats.AchievementList,
  resetStats: archeryStats.actions.reset,
  guide: {
    version: GUIDE_VERSION,
    selectVersionSeen: selectGuideVersionSeen,
    markSeen: guideActions.markSeen,
    selectInput: (state): GuideInput => ({ wind: playerSettings.select(state).wind }),
    getSteps: (input, { touch, mode }) => getGuideSteps({ touch, mode, wind: (input as GuideInput).wind }),
    // Over the field, the first time a match starts (PlayScreen holds it)
    atStart: true
  }
}
