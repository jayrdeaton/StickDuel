import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Text } from 'react-native-paper'
import { type SharedValue, useAnimatedReaction } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

import { aimFrom, isCancel } from '../engine/flight'
import type { Aim, Archer, Vec } from '../engine/types'

const says = (degrees: number, power: number) => `${degrees}°  ${power}%`
const degreesOf = (aim: Aim) => Math.round((aim.angle * 180) / Math.PI)

interface AimReadoutProps {
  shooter: Archer
  pull: SharedValue<Vec>
  // This archer's shot before, to work from
  last?: Aim
  ink: string
}

/** The angle and the power being drawn, over those of the shot before: the same numbers are always the same shot */
export function AimReadout({ shooter, pull, last, ink }: AimReadoutProps) {
  const { facing, ducking } = shooter
  const [aim, setAim] = useState<Aim | null>(null)
  useAnimatedReaction(
    () => {
      const { x, y } = pull.get()
      return isCancel(x, y) ? null : aimFrom(x, y, facing, ducking)
    },
    (now, before) => {
      if (now?.angle !== before?.angle || now?.power !== before?.power) scheduleOnRN(setAim, now)
    }
  )
  return (
    <View style={styles.readout}>
      <Text style={[styles.now, { color: ink }]}>{aim ? says(degreesOf(aim), Math.round(aim.power * 100)) : ' '}</Text>
      {last ? <Text style={[styles.last, { color: ink }]}>Last {says(degreesOf(last), Math.round(last.power * 100))}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  last: { fontSize: 15, fontVariant: ['tabular-nums'], fontWeight: '600', opacity: 0.75 },
  now: { fontSize: 30, fontVariant: ['tabular-nums'], fontWeight: '700', lineHeight: 38 },
  readout: { alignItems: 'center' }
})
