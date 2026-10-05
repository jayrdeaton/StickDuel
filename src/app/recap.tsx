import { useVibration } from '@rific/feedback-press'
import { SkiaGate } from '@tastic/hud/skia-gate'
import { useRouter } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'

import { PLAYER_LABEL } from '@/constants/game'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { returnToLoadout, startMatch } from '@/redux/matchSlice'

// Hoisted to module scope so this stable reference lets SkiaGate's own
// useMemo(() => lazy(getComponent), [getComponent]) actually memoize across
// re-renders, instead of recreating the lazy component every render.
const getRecapCanvas = () => import('@/components/RecapCanvas')

const OUTCOME_LABEL: Record<string, string> = {
  miss: 'missed',
  'hit-head': 'landed a headshot on',
  'hit-torso': 'hit',
  'hit-arm': 'hit the arm of',
  'hit-leg': 'hit the leg of',
  'hit-foot-pin': 'pinned'
}

export default function RecapScreen() {
  const { width, height } = useWindowDimensions()
  const router = useRouter()
  const dispatch = useAppDispatch()
  const vibe = useVibration()

  const config = useAppSelector((s) => s.match.config)
  const shotLog = useAppSelector((s) => s.match.shotLog)
  const players = useAppSelector((s) => s.match.players)
  const winner = useAppSelector((s) => s.match.winner)

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{winner ? `${PLAYER_LABEL[winner]} wins!` : 'Match Recap'}</Text>

      <View style={styles.canvasContainer}>
        <SkiaGate getComponent={getRecapCanvas} componentProps={{ width, height: height * 0.42, config, shotLog, players }} />
      </View>

      <ScrollView style={styles.log} contentContainerStyle={styles.logContent}>
        {shotLog.map((shot, i) => (
          <Text key={i} style={styles.logLine}>
            <Text style={[styles.logPlayer, { color: players[shot.playerId].color }]}>{PLAYER_LABEL[shot.playerId]}</Text> {OUTCOME_LABEL[shot.outcome]} {shot.outcome !== 'miss' ? PLAYER_LABEL[shot.playerId === 'p1' ? 'p2' : 'p1'] : ''} — turn {shot.turnNumber}
          </Text>
        ))}
      </ScrollView>

      <View style={styles.buttonRow}>
        <Pressable
          style={[styles.button, styles.buttonSecondary]}
          onPress={() => {
            vibe.selection()
            dispatch(returnToLoadout())
            router.replace('/')
          }}
          accessibilityRole='button'
          accessibilityLabel='Return to menu'
        >
          <Text style={[styles.buttonText, styles.buttonTextSecondary]}>Menu</Text>
        </Pressable>
        <Pressable
          style={styles.button}
          onPress={() => {
            vibe.medium()
            dispatch(startMatch(config))
            router.replace('/game')
          }}
          accessibilityRole='button'
          accessibilityLabel='Rematch'
        >
          <Text style={styles.buttonText}>Rematch</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  button: { backgroundColor: '#f5a623', borderRadius: 12, flex: 1, paddingVertical: 16 },
  buttonRow: { flexDirection: 'row', gap: 12, paddingBottom: 32, paddingHorizontal: 20, paddingTop: 8 },
  buttonSecondary: { backgroundColor: 'rgba(255,255,255,0.1)' },
  buttonText: { color: '#1a1a1a', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  buttonTextSecondary: { color: '#fff' },
  canvasContainer: { marginTop: 8 },
  container: { backgroundColor: '#0f0f0f', flex: 1, paddingTop: 56 },
  log: { flex: 1, marginTop: 8 },
  logContent: { gap: 6, paddingHorizontal: 20, paddingVertical: 8 },
  logLine: { color: 'rgba(255,255,255,0.75)', fontSize: 13 },
  logPlayer: { fontWeight: '700' },
  title: { color: '#fff', fontSize: 26, fontWeight: '900', textAlign: 'center' }
})
