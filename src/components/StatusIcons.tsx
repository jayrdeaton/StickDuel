import { MaterialCommunityIcons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'

export default function StatusIcons({ armHit, isPinned, legHitCount }: { armHit: boolean; isPinned: boolean; legHitCount: number }) {
  if (!armHit && !isPinned && legHitCount === 0) return null

  return (
    <View style={styles.row}>
      {armHit && (
        <View style={styles.badge}>
          <MaterialCommunityIcons name='arm-flex-outline' size={14} color='#f87171' />
          <Text style={styles.label}>arm</Text>
        </View>
      )}
      {legHitCount > 0 && !isPinned && (
        <View style={styles.badge}>
          <MaterialCommunityIcons name='shoe-print' size={14} color='#fbbf24' />
          <Text style={styles.label}>x{legHitCount}</Text>
        </View>
      )}
      {isPinned && (
        <View style={styles.badge}>
          <MaterialCommunityIcons name='pin' size={14} color='#f87171' />
          <Text style={styles.label}>pinned</Text>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2
  },
  label: { color: '#fff', fontSize: 10, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 6 }
})
