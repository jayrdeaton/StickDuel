import { Button } from '@rific/feedback-press'
import { DialogHeader, overlayActionStyles, OverlayBackdrop, OverlayCard, SecondaryButton, useOverlayCardColors } from '@tastic/hud'
import type { Seat } from '@tastic/shell'
import { StyleSheet, View } from 'react-native'
import { Text } from 'react-native-paper'

export interface ResultCardProps {
  winner: Seat
  title: string
  scores: Record<Seat, number>
  colors: Record<Seat, string>
  onColors: Record<Seat, string>
  onAgain: () => void
  onQuit: () => void
}

/** The end of a match: who won, the rounds, and another */
export function ResultCard({ winner, title, scores, colors, onColors, onAgain, onQuit }: ResultCardProps) {
  const { fgMuted } = useOverlayCardColors()
  return (
    <OverlayBackdrop style={styles.backdrop}>
      <OverlayCard style={styles.card}>
        <DialogHeader icon='trophy' title={title} color={colors[winner]} />
        <Text variant='headlineMedium' style={styles.score} accessibilityLabel={`${scores[1]} to ${scores[2]}`}>
          <Text style={{ color: colors[1] }}>{scores[1]}</Text>
          <Text style={{ color: fgMuted }}> - </Text>
          <Text style={{ color: colors[2] }}>{scores[2]}</Text>
        </Text>
        <View style={overlayActionStyles.actions}>
          <SecondaryButton onPress={onQuit}>Quit</SecondaryButton>
          <Button mode='contained' onPress={onAgain} style={overlayActionStyles.actionButton} buttonColor={colors[1]} textColor={onColors[1]}>
            Play Again
          </Button>
        </View>
      </OverlayCard>
    </OverlayBackdrop>
  )
}

const styles = StyleSheet.create({
  backdrop: { paddingHorizontal: 24 },
  card: { maxWidth: 400, width: '100%' },
  score: { fontVariant: ['tabular-nums'], fontWeight: '700' }
})
