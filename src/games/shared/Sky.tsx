import { Circle, Group, LinearGradient, Rect, vec } from '@shopify/react-native-skia'
import { memo } from 'react'

import type { Scenery } from './scenery'

export interface SkyProps {
  width: number
  height: number
  ground: number
  scenery: Scenery
}

/** The sky, which nothing moves */
export const Sky = memo(function Sky({ width, height, ground, scenery }: SkyProps) {
  const orb = Math.min(width, height) * 0.085
  return (
    <Group>
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient start={vec(0, 0)} end={vec(0, ground)} colors={[...scenery.sky]} positions={[0, 0.6, 1]} />
      </Rect>
      <Circle cx={width * 0.72} cy={ground * 0.42} r={orb * 1.7} color={scenery.orb} opacity={0.14} />
      <Circle cx={width * 0.72} cy={ground * 0.42} r={orb} color={scenery.orb} opacity={0.95} />
    </Group>
  )
})
