import React, { useEffect } from 'react'
import { StyleSheet } from 'react-native'
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import Svg, { Line } from 'react-native-svg'
import { scheduleOnRN } from 'react-native-worklets'

import { TRAJECTORY_SAMPLE_DT_MS } from '@/constants/game'
import { Vector2 } from '@/types'

const ARROW_LENGTH = 22

interface ArrowFlightProps {
  path: Vector2[]
  color: string
  onComplete: () => void
}

export default function ArrowFlight({ path, color, onComplete }: ArrowFlightProps) {
  const playhead = useSharedValue(0)
  const durationMs = Math.max(1, (path.length - 1) * TRAJECTORY_SAMPLE_DT_MS)

  const progressRange = React.useMemo(() => path.map((_, i) => (path.length > 1 ? i / (path.length - 1) : 0)), [path])
  const xs = React.useMemo(() => path.map((p) => p.x), [path])
  const ys = React.useMemo(() => path.map((p) => p.y), [path])
  const angles = React.useMemo(
    () =>
      path.map((p, i) => {
        const next = path[Math.min(i + 1, path.length - 1)]
        return (Math.atan2(next.y - p.y, next.x - p.x) * 180) / Math.PI
      }),
    [path]
  )

  useEffect(() => {
    playhead.value = 0
    playhead.value = withTiming(1, { duration: durationMs }, (finished) => {
      if (finished) scheduleOnRN(onComplete)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path])

  const style = useAnimatedStyle(() => {
    if (progressRange.length < 2) return { opacity: 0 }
    const x = interpolate(playhead.value, progressRange, xs, Extrapolation.CLAMP)
    const y = interpolate(playhead.value, progressRange, ys, Extrapolation.CLAMP)
    const rotate = interpolate(playhead.value, progressRange, angles, Extrapolation.CLAMP)
    return {
      left: x - ARROW_LENGTH / 2,
      top: y - ARROW_LENGTH / 2,
      transform: [{ rotate: rotate + 'deg' }]
    }
  })

  return (
    <Animated.View style={[styles.arrow, style]} pointerEvents='none'>
      <Svg width={ARROW_LENGTH} height={ARROW_LENGTH} viewBox={`0 0 ${ARROW_LENGTH} ${ARROW_LENGTH}`}>
        <Line x1={2} y1={ARROW_LENGTH / 2} x2={ARROW_LENGTH - 6} y2={ARROW_LENGTH / 2} stroke={color} strokeWidth={3} strokeLinecap='round' />
        <Line x1={ARROW_LENGTH - 10} y1={ARROW_LENGTH / 2 - 4} x2={ARROW_LENGTH - 2} y2={ARROW_LENGTH / 2} stroke={color} strokeWidth={3} strokeLinecap='round' />
        <Line x1={ARROW_LENGTH - 10} y1={ARROW_LENGTH / 2 + 4} x2={ARROW_LENGTH - 2} y2={ARROW_LENGTH / 2} stroke={color} strokeWidth={3} strokeLinecap='round' />
      </Svg>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  arrow: { height: ARROW_LENGTH, position: 'absolute', width: ARROW_LENGTH }
})
