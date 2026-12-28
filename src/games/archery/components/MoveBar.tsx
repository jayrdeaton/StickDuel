import { IconButton } from '@rific/feedback-press'
import { StyleSheet, View } from 'react-native'

import { canDuck, stepTo } from '../engine/duel'
import type { Duel } from '../engine/types'

interface MoveBarProps {
  duel: Duel
  // Steps a turn starts with
  steps: number
  color: string
  onColor: string
  enabled: boolean
  onStep: (direction: 1 | -1) => void
  onDuck: () => void
}

/** Step left, duck, step right, and how many steps are left to spend on them */
export function MoveBar({ duel, steps, color, onColor, enabled, onStep, onDuck }: MoveBarProps) {
  const { ducking } = duel.archers[duel.turn]
  const button = (icon: string, label: string, able: boolean, onPress: () => void) => <IconButton icon={icon} size={28} mode='contained' containerColor={color} iconColor={onColor} disabled={!enabled || !able} accessibilityLabel={label} onPress={onPress} style={[styles.button, !(enabled && able) && styles.off]} />
  return (
    <View style={styles.bar}>
      <View style={styles.pips} accessible accessibilityLabel={`${duel.steps} of ${steps} steps left`}>
        {Array.from({ length: steps }, (_, i) => (
          <View key={i} style={[styles.pip, i < duel.steps && { backgroundColor: color }]} />
        ))}
      </View>
      <View style={styles.buttons}>
        {button('chevron-left', 'Step Left', stepTo(duel, -1) !== null, () => onStep(-1))}
        {button(ducking ? 'human-handsup' : 'arrow-collapse-down', ducking ? 'Stand Up' : 'Duck', canDuck(duel), onDuck)}
        {button('chevron-right', 'Step Right', stepTo(duel, 1) !== null, () => onStep(1))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { alignItems: 'center', gap: 8 },
  button: { borderRadius: 18, height: 56, margin: 0, width: 64 },
  buttons: { flexDirection: 'row', gap: 12 },
  off: { opacity: 0.35 },
  pip: { backgroundColor: 'rgba(255, 255, 255, 0.22)', borderRadius: 3, height: 6, width: 18 },
  pips: { flexDirection: 'row', gap: 5, height: 6 }
})
