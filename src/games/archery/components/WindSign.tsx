import { StyleSheet, View } from 'react-native'
import { Icon, Text } from 'react-native-paper'

/** Which way the wind blows, and how hard, 0 to 10 */
export function WindSign({ wind, ink }: { wind: number; ink: string }) {
  const force = Math.round(Math.abs(wind) / 11)
  const says = force === 0 ? 'No wind' : `Wind ${force}, blowing ${wind > 0 ? 'right' : 'left'}`
  const arrow = (side: 1 | -1) => (force > 0 && Math.sign(wind) === side ? <Icon source={side === 1 ? 'arrow-right-bold' : 'arrow-left-bold'} size={18} color={ink} /> : <View style={styles.gap} />)
  return (
    <View style={styles.sign} accessible accessibilityLabel={says}>
      {arrow(-1)}
      <Icon source='weather-windy' size={18} color={ink} />
      <Text variant='titleMedium' style={[styles.force, { color: ink }]}>
        {force}
      </Text>
      {arrow(1)}
    </View>
  )
}

const styles = StyleSheet.create({
  force: { fontVariant: ['tabular-nums'], fontWeight: '700' },
  gap: { width: 18 },
  sign: { alignItems: 'center', flexDirection: 'row', gap: 4 }
})
