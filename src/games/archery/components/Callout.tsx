import { StyleSheet, View } from 'react-native'
import { Text } from 'react-native-paper'
import Animated, { FadeOut, useReducedMotion, ZoomIn } from 'react-native-reanimated'

import { TITLE_FONT } from '@/constants/fonts'

interface CalloutProps {
  words: string
  color: string
  // The banner behind them, in the color of whoever they're about. None for a miss.
  banner?: string
}

/** What just happened, in big letters over the field */
export function Callout({ words, color, banner }: CalloutProps) {
  const still = useReducedMotion()
  return (
    <Animated.View key={words} entering={still ? undefined : ZoomIn.duration(160)} exiting={still ? undefined : FadeOut.duration(160)} pointerEvents='none' accessibilityLiveRegion='polite' style={styles.holder}>
      <View style={[styles.banner, banner ? { backgroundColor: banner } : null]}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.words, { color }]}>
          {words}
        </Text>
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  banner: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 2, transform: [{ rotate: '-2deg' }] },
  holder: { maxWidth: '100%' },
  words: { fontFamily: TITLE_FONT, fontSize: 40, letterSpacing: 1.5, lineHeight: 50, paddingHorizontal: 6, textAlign: 'center' }
})
