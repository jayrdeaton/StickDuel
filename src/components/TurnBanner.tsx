import { StyleSheet, Text, View } from 'react-native'

import { PLAYER_LABEL } from '@/constants/game'
import { PlayerId } from '@/types'

export default function TurnBanner({ activePlayer, turnNumber, color }: { activePlayer: PlayerId; turnNumber: number; color: string }) {
  return (
    <View style={styles.container} pointerEvents='none'>
      <Text style={styles.turnNumber}>TURN {turnNumber}</Text>
      <Text style={[styles.playerLabel, { color }]}>{PLAYER_LABEL[activePlayer]}&apos;s shot</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingTop: 4 },
  playerLabel: { fontSize: 18, fontWeight: '800' },
  turnNumber: { color: 'rgba(255,255,255,0.35)', fontSize: 11, letterSpacing: 2 }
})
