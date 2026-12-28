import type { GameDefinition } from '@tastic/shell'

import { GameIcon } from './components/GameIcon'
import { getGuideSteps, GUIDE_VERSION, guideActions, guideReducer, selectGuideVersionSeen } from './guide'
import PlayScreen from './PlayScreen'
import { playerSettings } from './settings'
import { joustStats } from './stats'
import { useLoadout } from './useLoadout'

interface GuideInput {
  target: number
}

// Joust. Its id and its store keys (joustSettings, joustControls, joustAchievements,
// joustGuide) are fixed once the app ships.
export const joust: GameDefinition = {
  id: 'joust',
  title: 'Joust',
  blurb: 'Charge, feint, and knock them off their horse.',
  icon: GameIcon,
  seatTwo: ['cpu', 'person'],
  // Two people share one upright screen, each with their own side of it: one setup page between them
  passedAround: true,
  reducers: { ...playerSettings.reducers, ...joustStats.reducers, joustGuide: guideReducer },
  Provider: joustStats.Provider,
  useLoadout,
  PlayScreen,
  StatsSections: joustStats.StatsSections,
  AchievementList: joustStats.AchievementList,
  resetStats: joustStats.actions.reset,
  guide: {
    version: GUIDE_VERSION,
    selectVersionSeen: selectGuideVersionSeen,
    markSeen: guideActions.markSeen,
    selectInput: (state): GuideInput => ({ target: playerSettings.select(state).target }),
    getSteps: (input, { touch, mode }) => getGuideSteps({ touch, mode, target: (input as GuideInput).target }),
    // Over the field, the first time a match starts (PlayScreen holds it)
    atStart: true
  }
}
