import { Group, Path, Skia } from '@shopify/react-native-skia'
import { memo, useMemo } from 'react'
import { useDerivedValue } from 'react-native-reanimated'

import type { SkyProps } from './Sky'

// How far each layer moves with the camera: the further off, the less
const FAR = 0.08
const NEAR = 0.22
const CLOUD = 0.4

// Wide enough that the camera at the end of its reach still has some on either side
function ridge(width: number, reach: number, bottom: number, base: number, parallax: number, waves: readonly [number, number, number][]) {
  const spare = reach * parallax * 1.2
  const path = Skia.PathBuilder.Make().moveTo(-spare, bottom)
  for (let x = -spare; x <= width + spare; x += 10) path.lineTo(x, base - waves.reduce((y, [size, length, shift]) => y + size * (0.5 + 0.5 * Math.sin(x / length + shift)), 0))
  return path
    .lineTo(width + spare, bottom)
    .close()
    .build()
}

interface HillsProps extends SkyProps {
  // Where in the world the window's middle is
  view: { get: () => { x: number; y: number } }
  // The furthest it goes to either side
  reach: number
}

/** Two lines of hills and the clouds over them, drifting by as the camera goes along and up with an arrow */
export const Hills = memo(function Hills({ width, height, ground, scenery, view, reach }: HillsProps) {
  const { far, near, clouds } = useMemo(() => {
    const clouds = Skia.PathBuilder.Make()
    const spare = reach * CLOUD * 1.2
    for (let i = 0, x = -spare; x < width + spare; i++, x += 150) {
      const y = ground * 0.62 - ((i * 0.618) % 1) * 900
      const size = 34 + ((i * 17) % 30)
      // Puffs along a flat bottom
      for (const [along, up, r] of [
        [0, 0.3, 0.3],
        [0.45, 0.5, 0.5],
        [1, 0.4, 0.42],
        [1.4, 0.24, 0.24]
      ])
        clouds.addCircle(x + along * size, y - up * size, r * size)
      clouds.addRRect(Skia.RRectXY(Skia.XYWHRect(x - size * 0.3, y - size * 0.36, size * 1.94, size * 0.36), size * 0.18, size * 0.18))
    }
    return {
      far: ridge(width, reach, height, ground - 26, FAR, [
        [70, 130, 0.6],
        [26, 47, 2]
      ]),
      near: ridge(width, reach, height, ground - 4, NEAR, [
        [44, 90, 3.4],
        [14, 31, 1]
      ]),
      clouds: clouds.build()
    }
  }, [width, height, ground, reach])
  const farAt = useDerivedValue(() => [{ translateX: -view.get().x * FAR }, { translateY: -view.get().y * FAR }])
  const nearAt = useDerivedValue(() => [{ translateX: -view.get().x * NEAR }, { translateY: -view.get().y * NEAR }])
  const cloudsAt = useDerivedValue(() => [{ translateX: -view.get().x * CLOUD }, { translateY: -view.get().y * CLOUD }])
  return (
    <Group>
      <Path path={clouds} transform={cloudsAt} color={scenery.leaf} opacity={0.4} />
      <Path path={far} transform={farAt} color={scenery.far} />
      <Path path={near} transform={nearAt} color={scenery.near} />
    </Group>
  )
})
