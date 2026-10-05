import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useVibration } from '@rific/feedback-press'
import { Pressable, StyleSheet, View } from 'react-native'

interface MoveControlsProps {
  canMoveLeft: boolean
  canMoveRight: boolean
  canToggleDuck: boolean
  isDucking: boolean
  isPinned: boolean
  onMoveLeft: () => void
  onMoveRight: () => void
  onToggleDuck: () => void
}

export default function MoveControls({ canMoveLeft, canMoveRight, canToggleDuck, isDucking, isPinned, onMoveLeft, onMoveRight, onToggleDuck }: MoveControlsProps) {
  const vibe = useVibration()

  return (
    <View style={styles.row}>
      <Pressable
        style={[styles.button, (!canMoveLeft || isPinned) && styles.buttonDisabled]}
        disabled={!canMoveLeft || isPinned}
        onPress={() => {
          vibe.selection()
          onMoveLeft()
        }}
        accessibilityRole='button'
        accessibilityLabel='Step left'
      >
        <MaterialCommunityIcons name='arrow-left-bold' size={22} color='#fff' />
      </Pressable>

      <Pressable
        style={[styles.button, styles.duckButton, !canToggleDuck && styles.buttonDisabled, isDucking && styles.duckButtonActive]}
        disabled={!canToggleDuck}
        onPress={() => {
          vibe.selection()
          onToggleDuck()
        }}
        accessibilityRole='button'
        accessibilityLabel={isDucking ? 'Stand up' : 'Duck'}
      >
        <MaterialCommunityIcons name={isDucking ? 'account' : 'account-arrow-down'} size={22} color='#fff' />
      </Pressable>

      <Pressable
        style={[styles.button, (!canMoveRight || isPinned) && styles.buttonDisabled]}
        disabled={!canMoveRight || isPinned}
        onPress={() => {
          vibe.selection()
          onMoveRight()
        }}
        accessibilityRole='button'
        accessibilityLabel='Step right'
      >
        <MaterialCommunityIcons name='arrow-right-bold' size={22} color='#fff' />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    height: 48,
    justifyContent: 'center',
    width: 48
  },
  buttonDisabled: { opacity: 0.3 },
  duckButton: { width: 64 },
  duckButtonActive: { backgroundColor: 'rgba(59,130,246,0.4)' },
  row: { flexDirection: 'row', gap: 12, justifyContent: 'center' }
})
