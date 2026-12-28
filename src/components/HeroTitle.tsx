import type { HeroTitleProps } from '@tastic/shell'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { Text, useTheme } from 'react-native-paper'
import Svg, { Path } from 'react-native-svg'

import { TITLE_FONT } from '@/constants/fonts'
import { Stickman } from '@/games/archery/components/Stickman'
import { Knight } from '@/games/joust/components/Knight'
import { sceneryFor } from '@/games/shared/scenery'

const WIDTH = 330
const FIELD = 150
const LETTERS = 86
const HEIGHT = FIELD + LETTERS
const WINDOW_MARGIN = 24

/** Home's wordmark: an archer and a rider in the players' colors, the arrow already loosed and the lance already down,
 *  over the name */
export function HeroTitle({ words, color, p1Color, p2Color, fit, scale }: HeroTitleProps) {
  const { width } = useWindowDimensions()
  const { shaft } = sceneryFor(useTheme().dark)
  let size = scale ?? 1
  if (width > 0) size = Math.min(size, (width - WINDOW_MARGIN * 2) / WIDTH)
  if (fit) size = Math.min(size, fit.width / WIDTH, fit.height / HEIGHT)
  return (
    <View style={styles.hero} accessible accessibilityRole='header' accessibilityLabel={words.join(' ')}>
      <Svg width={WIDTH * size} height={FIELD * size} viewBox={`0 0 ${WIDTH} ${FIELD}`}>
        <Path d='M14,144 H316' stroke={color} strokeWidth={3} strokeLinecap='round' opacity={0.35} />
        <Path d='M80,48 Q116,14 152,16' stroke={p1Color} strokeWidth={4} strokeLinecap='round' strokeDasharray='1,9' fill='none' />
        <Path d='M154,16 L190,25 M190,25 L181.5,26.5 M190,25 L183,20' stroke={color} strokeWidth={3} strokeLinecap='round' fill='none' />
        <Stickman x={44} y={141} facing={1} color={p1Color} wood={color} angle={0.6} />
        <Knight x={262} y={141} facing={-1} color={p2Color} horse={shaft} ink={color} aim={1} shield={0.35} lance={1} run={1} gone={12} size={0.9} />
      </Svg>
      <Text style={{ color, fontFamily: TITLE_FONT, fontSize: 72 * size, lineHeight: LETTERS * size, letterSpacing: 2 * size, paddingHorizontal: 6 * size }}>{words.join(' ')}</Text>
    </View>
  )
}

const styles = StyleSheet.create({ hero: { alignItems: 'center' } })
