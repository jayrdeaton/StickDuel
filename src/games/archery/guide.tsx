import { useAutoPaperTheme } from '@rific/auto-paper'
import type { GuideStep } from '@tastic/hud/guide'
import { createGameGuideSlice, type RoundMode } from '@tastic/shell'
import { View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'

import { Stickman } from './components/Stickman'
import type { WindChoice } from './engine/types'

// The version of the How to Play cards this build teaches. Bump it only when a controls or rules change would leave the
// cards teaching something wrong: every player sees them once more.
export const GUIDE_VERSION = 1

// Which version this player has finished or skipped, under archeryGuide.
const slice = createGameGuideSlice('archeryGuide')
export const guideActions = slice.actions
export const guideReducer = slice.reducer
export const selectGuideVersionSeen = slice.selectVersionSeen

function Art({ card }: { card: 'draw' | 'range' | 'hit' | 'move' }) {
  const { colors } = useAutoPaperTheme()
  const wood = colors.onSurface
  const label = { draw: 'A finger dragging back and down as an archer draws their bow', range: 'Two arrows landing short of the other archer, each nearer than the last', hit: 'An arrow curving over to the other archer', move: 'One archer standing and one ducking' }[card]
  return (
    <View accessible accessibilityRole='image' accessibilityLabel={label}>
      <Svg width={210} height={116} viewBox='0 0 210 116'>
        <Path d='M6,108 H204' stroke={colors.outline} strokeWidth={3} strokeLinecap='round' />
        {card === 'draw' ? (
          <>
            <Stickman x={132} y={106} facing={1} color={colors.primary} wood={wood} angle={0.45} draw={0.9} />
            <Path d='M84,42 L42,64' stroke={wood} strokeWidth={3} strokeLinecap='round' strokeDasharray='1,8' />
            <Circle cx={84} cy={42} r={7} stroke={wood} strokeWidth={2} fill='none' opacity={0.6} />
            <Circle cx={40} cy={65} r={10} fill={wood} opacity={0.55} />
          </>
        ) : null}
        {card === 'range' ? (
          <>
            <Path d='M8,70 Q50,10 92,106 M8,62 Q74,-26 140,106' stroke={colors.primary} strokeWidth={3} strokeLinecap='round' strokeDasharray='1,8' fill='none' />
            <Stickman x={184} y={106} facing={-1} color={colors.secondary} wood={wood} />
          </>
        ) : null}
        {card === 'hit' ? (
          <>
            <Stickman x={26} y={106} facing={1} color={colors.primary} wood={wood} angle={0.6} />
            <Stickman x={180} y={106} facing={-1} color={colors.secondary} wood={wood} />
            <Path d='M54,18 Q118,-22 170,14' stroke={colors.primary} strokeWidth={3} strokeLinecap='round' strokeDasharray='1,8' fill='none' />
          </>
        ) : null}
        {card === 'move' ? (
          <>
            <Stickman x={60} y={106} facing={1} color={colors.primary} wood={wood} />
            <Stickman x={150} y={106} facing={1} color={colors.primary} wood={wood} duck={1} />
          </>
        ) : null}
      </Svg>
    </View>
  )
}

/** Drawing the bow, what a hit does, moving, and the wind where there's any */
export function getGuideSteps({ touch, mode, wind }: { touch: boolean; mode: RoundMode; wind: WindChoice }): GuideStep[] {
  return [
    { title: 'Draw and Loose', body: `${touch ? 'Drag back anywhere' : 'Hold the mouse and drag back'}, then let go. Pull further for more power, or let go near the start to cancel.`, art: <Art card='draw' /> },
    { title: 'Find the Range', body: 'Your opponent is far out of sight. Follow each arrow to see where it lands, then change your angle or power. Your last numbers stay up to work from.', art: <Art card='range' /> },
    { title: 'Hit Your Mark', body: 'Head or body wins the round. An arm weakens their bow, a leg slows them, and a steep shot at the foot pins them.', art: <Art card='hit' /> },
    { title: 'Move First', body: `Step or duck before you shoot. Ducking makes you smaller until your next turn.${wind === 'none' ? '' : ' The wind holds until the round ends.'}${mode === 'twoPlayer' ? ' Take turns on one device.' : ''}`, art: <Art card='move' /> }
  ]
}
