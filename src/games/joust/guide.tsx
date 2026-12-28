import { useAutoPaperTheme } from '@rific/auto-paper'
import type { GuideStep } from '@tastic/hud/guide'
import { createGameGuideSlice, type RoundMode } from '@tastic/shell'
import { View } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import { Knight } from './components/Knight'

// The version of the How to Play cards this build teaches. Bump it only when a controls or rules change would leave the
// cards teaching something wrong: every player sees them once more.
export const GUIDE_VERSION = 1

// Which version this player has finished or skipped, under joustGuide.
const slice = createGameGuideSlice('joustGuide')
export const guideActions = slice.actions
export const guideReducer = slice.reducer
export const selectGuideVersionSeen = slice.selectVersionSeen

function Art({ card }: { card: 'charge' | 'strike' | 'block' }) {
  const { colors } = useAutoPaperTheme()
  const look = { horse: colors.onSurfaceVariant, ink: colors.onSurface, size: 0.62, y: 106 }
  const label = { charge: 'Two riders charging at each other', strike: "A lance passing over the other rider's shield", block: "A shield raised to meet the other rider's lance" }[card]
  const near = card === 'charge' ? 0 : 1
  return (
    <View accessible accessibilityRole='image' accessibilityLabel={label}>
      <Svg width={210} height={116} viewBox='0 0 210 116'>
        <Path d='M6,108 H204' stroke={colors.outline} strokeWidth={3} strokeLinecap='round' />
        <Knight {...look} x={near ? 64 : 44} facing={1} color={colors.primary} shield={card === 'block' ? 0 : 1} lance={card === 'strike' ? 1 : 0} aim={0} run={1} gone={12} />
        <Knight {...look} x={near ? 146 : 166} facing={-1} color={colors.secondary} shield={card === 'strike' ? 2 : 1} lance={card === 'block' ? 1 : 0} aim={0} run={1} gone={70} />
      </Svg>
    </View>
  )
}

/** Moving the shield, lowering the lance, and when */
export function getGuideSteps({ touch, mode, target }: { touch: boolean; mode: RoundMode; target: number }): GuideStep[] {
  return [
    { title: 'Raise Your Shield', body: `Both riders charge at once. ${touch ? 'Tap' : 'Press'} Shield to hold it high, middle or low, and move it as often as you like. It stops a lance at the same height.${mode === 'twoPlayer' ? ' Each player has their own side of the screen.' : ''}`, art: <Art card='block' /> },
    { title: 'Lower Your Lance', body: `${touch ? 'Tap' : 'Press'} Lance to aim high, middle or low, once each pass. Strike where the other shield is not. If both land, the higher one wins.`, art: <Art card='strike' /> },
    { title: 'Time It', body: `Strike early and they can see it and block. Strike at the last second and it hits harder. Wait too long and it never lands. ${target === 1 ? 'One pass wins.' : `First to win ${target} passes.`}`, art: <Art card='charge' /> }
  ]
}
