import { IconButton, useVibration } from '@rific/feedback-press'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import SettingsDialog from '@/components/SettingsDialog'

export default function MenuScreen() {
  const router = useRouter()
  const vibe = useVibration()
  const [settingsOpen, setSettingsOpen] = useState(false)

  return (
    <View style={styles.container}>
      <View style={styles.cornerRow}>
        <IconButton icon='trophy' onPress={() => router.push('/achievements')} accessibilityLabel='Achievements' />
        <IconButton icon='cog' onPress={() => setSettingsOpen(true)} accessibilityLabel='Settings' />
      </View>

      <Text style={styles.title}>Archery Duel</Text>
      <Text style={styles.subtitle}>Pass-and-play stickman archery</Text>

      <Pressable
        style={styles.button}
        onPress={() => {
          vibe.selection()
          router.push('/loadout')
        }}
        accessibilityRole='button'
        accessibilityLabel='Start duel'
      >
        <Text style={styles.buttonText}>Start Duel</Text>
      </Pressable>

      <SettingsDialog visible={settingsOpen} onDismiss={() => setSettingsOpen(false)} />
    </View>
  )
}

const styles = StyleSheet.create({
  button: { backgroundColor: '#f5a623', borderRadius: 14, marginTop: 32, paddingHorizontal: 48, paddingVertical: 18 },
  buttonText: { color: '#1a1a1a', fontSize: 18, fontWeight: '800' },
  container: { alignItems: 'center', backgroundColor: '#0f0f0f', flex: 1, justifyContent: 'center' },
  cornerRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingTop: 44, position: 'absolute', right: 8, top: 0 },
  subtitle: { color: 'rgba(255,255,255,0.5)', fontSize: 14, marginTop: 8 },
  title: { color: '#fff', fontSize: 40, fontWeight: '900', letterSpacing: 1 }
})
