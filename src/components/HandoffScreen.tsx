import { useVibration } from '@rific/feedback-press'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { PLAYER_LABEL } from '@/constants/game'
import { PlayerState } from '@/types'

interface HandoffScreenProps {
  nextPlayer: PlayerState
  onReady: () => void
}

// Shown between turns so the same shared screen isn't showing the next shot lining up while the
// phone is still being physically handed from one archer to the other — matches HexFleet's
// identically-shaped HandoffScreen (the fleet's other turn-based, pass-and-play precedent).
export default function HandoffScreen({ nextPlayer, onReady }: HandoffScreenProps) {
  const vibe = useVibration()

  return (
    <View style={[styles.container, { backgroundColor: nextPlayer.color + '22' }]}>
      <View style={styles.inner}>
        <View style={[styles.badge, { backgroundColor: nextPlayer.color }]}>
          <Text style={styles.badgeText}>{PLAYER_LABEL[nextPlayer.id].toUpperCase()}</Text>
        </View>
        <Text style={styles.title}>Pass the phone</Text>
        <Text style={[styles.name, { color: nextPlayer.color }]}>{PLAYER_LABEL[nextPlayer.id]}&apos;s turn</Text>
        <Text style={styles.sub}>Aim in secret — your opponent shouldn&apos;t see</Text>
        <Pressable
          style={[styles.btn, { backgroundColor: nextPlayer.color }]}
          onPress={() => {
            vibe.selection()
            onReady()
          }}
          accessibilityRole='button'
          accessibilityLabel="I'm ready"
        >
          <Text style={styles.btnText}>I&apos;m ready →</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: { borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700', letterSpacing: 2 },
  btn: { borderRadius: 12, marginTop: 24, paddingHorizontal: 40, paddingVertical: 16 },
  btnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  container: { ...StyleSheet.absoluteFill, alignItems: 'center', backgroundColor: '#0f0f0f', justifyContent: 'center' },
  inner: { alignItems: 'center', gap: 16, paddingHorizontal: 40 },
  name: { fontSize: 32, fontWeight: '800' },
  sub: { color: 'rgba(255,255,255,0.4)', fontSize: 14, textAlign: 'center' },
  title: { color: 'rgba(255,255,255,0.6)', fontSize: 16 }
})
