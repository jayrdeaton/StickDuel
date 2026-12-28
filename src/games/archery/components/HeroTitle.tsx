import type { HeroTitleProps } from '@tastic/shell'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { Text } from 'react-native-paper'
import Svg, { Path } from 'react-native-svg'

import { TITLE_FONT } from '@/constants/fonts'

import { Stickman } from './Stickman'

const WIDTH = 330
const FIELD = 150
const LETTERS = 78
const HEIGHT = FIELD + LETTERS
const WINDOW_MARGIN = 24

/** Home's wordmark: two archers in the players' colors with an arrow in the air between them, over the name */
export function HeroTitle({ words, color, p1Color, p2Color, fit, scale }: HeroTitleProps) {
  const { width } = useWindowDimensions()
  let size = scale ?? 1
  if (width > 0) size = Math.min(size, (width - WINDOW_MARGIN * 2) / WIDTH)
  if (fit) size = Math.min(size, fit.width / WIDTH, fit.height / HEIGHT)
  return (
    <View style={styles.hero} accessible accessibilityRole='header' accessibilityLabel={words.join(' ')}>
      <Svg width={WIDTH * size} height={FIELD * size} viewBox={`0 0 ${WIDTH} ${FIELD}`}>
        <Path d='M14,144 H316' stroke={color} strokeWidth={3} strokeLinecap='round' opacity={0.35} />
        <Path d='M78,52 Q132,8 188,24' stroke={p1Color} strokeWidth={4} strokeLinecap='round' strokeDasharray='1,9' fill='none' />
        <Path d='M190,25 L226,38 M226,38 L217.5,38.5 M226,38 L220,32' stroke={color} strokeWidth={3} strokeLinecap='round' fill='none' />
        <Stickman x={44} y={141} facing={1} color={p1Color} wood={color} angle={0.65} />
        <Stickman x={286} y={141} facing={-1} color={p2Color} wood={color} angle={0.3} draw={0.9} />
      </Svg>
      <Text style={{ color, fontFamily: TITLE_FONT, fontSize: 64 * size, lineHeight: LETTERS * size, letterSpacing: 2 * size, paddingHorizontal: 6 * size }}>{words.join(' ')}</Text>
    </View>
  )
}

const styles = StyleSheet.create({ hero: { alignItems: 'center' } })
