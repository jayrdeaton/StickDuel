import { StyleSheet, Text, View } from 'react-native'

export default function StepBudgetIndicator({ stepsRemaining, costMultiplier }: { stepsRemaining: number; costMultiplier: number }) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>
        {stepsRemaining} step{stepsRemaining === 1 ? '' : 's'} left{costMultiplier > 1 ? ` · ${costMultiplier}x cost` : ''}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4
  },
  text: { color: '#fff', fontSize: 13, fontWeight: '600' }
})
