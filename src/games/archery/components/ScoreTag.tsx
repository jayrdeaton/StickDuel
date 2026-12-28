import { StyleSheet, View } from 'react-native'
import { Icon, Text } from 'react-native-paper'

import type { Archer } from '../engine/types'

interface ScoreTagProps {
  name: string
  color: string
  onColor: string
  ink: string
  score: number
  target: number
  archer: Archer
  lit: boolean
  right?: boolean
}

/** One archer's name, the rounds they've won, and where they've been hit */
export function ScoreTag({ name, color, onColor, ink, score, target, archer, lit, right = false }: ScoreTagProps) {
  const hurts = [archer.armHit && { icon: 'arm-flex-outline', says: 'arm hit' }, archer.legHits > 0 && { icon: 'shoe-print', says: 'leg hit' }, archer.pinned && { icon: 'pin', says: 'pinned' }].filter((hurt) => !!hurt)
  return (
    <View style={[styles.tag, right && styles.right]} accessible accessibilityLabel={[`${name}, ${score} of ${target} rounds`, ...hurts.map(({ says }) => says)].join(', ')}>
      <View style={[styles.name, { backgroundColor: color }, !lit && styles.waiting]}>
        <Text variant='labelLarge' numberOfLines={1} style={{ color: onColor }}>
          {name}
        </Text>
      </View>
      <View style={[styles.row, right && styles.reversed]}>
        {Array.from({ length: target }, (_, i) => (
          <View key={i} style={[styles.pip, { borderColor: ink }, i < score && { backgroundColor: color }]} />
        ))}
        {hurts.map(({ icon }) => (
          <Icon key={icon} source={icon} size={15} color={ink} />
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  name: { borderRadius: 8, maxWidth: 116, paddingHorizontal: 9, paddingVertical: 3 },
  pip: { borderRadius: 5, borderWidth: 1.5, height: 10, width: 10 },
  reversed: { flexDirection: 'row-reverse' },
  right: { alignItems: 'flex-end' },
  row: { alignItems: 'center', flexDirection: 'row', gap: 4, height: 16 },
  tag: { alignItems: 'flex-start', gap: 5 },
  waiting: { opacity: 0.6 }
})
