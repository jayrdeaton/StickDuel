import { callWorkletCallback, useWorkletCallback } from '@rific/core'
import { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { Icon, Text } from 'react-native-paper'
import { scheduleOnRN } from 'react-native-worklets'

import { HEIGHTS } from '../engine/constants'
import type { Height, Rider } from '../engine/types'

export const ROW = 52
const GAP = 6
const CAPTION = 18
export const PAD_HEIGHT = CAPTION + (ROW + GAP) * 3

export type Part = 'shield' | 'lance'
const NAMES: Record<Height, string> = { high: 'High', middle: 'Middle', low: 'Low' }
const ICONS: Record<Height, string> = { high: 'chevron-up', middle: 'minus', low: 'chevron-down' }

interface KeyProps {
  label: string
  icon: string
  // The key on the keyboard that does the same, at a computer
  letter?: string
  color: string
  onColor: string
  filled: boolean
  faded: boolean
  onPress: () => void
}

// A gesture of its own rather than a Pressable: two people press at the same moment, and it counts as the finger comes down
function PadKey({ label, icon, letter, color, onColor, filled, faded, onPress }: KeyProps) {
  const ink = filled ? onColor : '#FFFFFF'
  const press = useWorkletCallback(onPress)
  const tap = useMemo(
    () =>
      Gesture.Tap()
        .maxDuration(100000)
        .onBegin(() => scheduleOnRN(callWorkletCallback, press)),
    [press]
  )
  return (
    <GestureDetector gesture={tap}>
      <View accessible accessibilityRole='button' accessibilityLabel={label} aria-selected={filled} aria-disabled={faded} accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={onPress} style={[styles.key, { borderColor: color }, filled && { backgroundColor: color }, faded && styles.faded]}>
        <Icon source={icon} size={26} color={ink} />
        {letter ? (
          <Text variant='labelSmall' style={[styles.letter, { color: ink }]}>
            {letter}
          </Text>
        ) : null}
      </View>
    </GestureDetector>
  )
}

interface ControlPadProps {
  rider: Rider
  name: string
  color: string
  onColor: string
  // The lance only comes down in the charge
  charging: boolean
  mirrored: boolean
  letters: Record<Part, string> | null
  onShield: (height: Height) => void
  onLance: (height: Height) => void
}

/** A rider's shield and lance, each high, middle or low. The lance is on the inside, nearer the other rider. */
export function ControlPad({ rider, name, color, onColor, charging, mirrored, letters, onShield, onLance }: ControlPadProps) {
  const lowered = rider.lance?.height
  const column = (part: Part, caption: string) => (
    <View style={styles.column}>
      <Text variant='labelMedium' style={styles.caption}>
        {caption}
      </Text>
      {HEIGHTS.map((height, i) => {
        const filled = part === 'shield' ? rider.shield === height : lowered === height
        return <PadKey key={height} label={`${name}, ${caption} ${NAMES[height]}`} icon={ICONS[height]} letter={letters?.[part][i]} color={color} onColor={onColor} filled={filled} faded={part === 'lance' && !filled && (!charging || !!lowered)} onPress={() => (part === 'shield' ? onShield(height) : onLance(height))} />
      })}
    </View>
  )
  return (
    <View style={[styles.pad, mirrored && styles.mirrored]}>
      {column('shield', 'Shield')}
      {column('lance', 'Lance')}
    </View>
  )
}

const styles = StyleSheet.create({
  caption: { color: '#FFFFFF', height: CAPTION, lineHeight: CAPTION - 2, textAlign: 'center' },
  column: { flex: 1, gap: GAP },
  faded: { opacity: 0.35 },
  key: { alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.35)', borderRadius: 14, borderWidth: 2, height: ROW, justifyContent: 'center' },
  letter: { opacity: 0.8, position: 'absolute', right: 8, top: 4 },
  mirrored: { flexDirection: 'row-reverse' },
  pad: { flex: 1, flexDirection: 'row', gap: 8, maxWidth: 380 }
})
