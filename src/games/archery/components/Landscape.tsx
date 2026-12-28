import { Circle, Group, LinearGradient, Path, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia'
import { memo, useMemo } from 'react'
import { type SharedValue, useDerivedValue } from 'react-native-reanimated'

import type { Camera } from '../camera'
import { groundY, wallRect } from '../engine/arena'
import { OUT_X } from '../engine/constants'
import type { Arena } from '../engine/types'
import type { Scenery } from '../scenery'

interface SkyProps {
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

// How far each layer moves with the camera: the further off, the less
const FAR = 0.08
const NEAR = 0.22
const CLOUD = 0.4

// Wide enough that the camera at the end of its reach still has some on either side
function ridge(width: number, bottom: number, base: number, parallax: number, waves: readonly [number, number, number][]) {
  const spare = OUT_X * parallax * 1.2
  const path = Skia.PathBuilder.Make().moveTo(-spare, bottom)
  for (let x = -spare; x <= width + spare; x += 10) path.lineTo(x, base - waves.reduce((y, [size, length, shift]) => y + size * (0.5 + 0.5 * Math.sin(x / length + shift)), 0))
  return path
    .lineTo(width + spare, bottom)
    .close()
    .build()
}

/** Two lines of hills and the clouds over them, drifting by as the camera goes along and up with an arrow */
export const Hills = memo(function Hills({ width, height, ground, scenery, view }: SkyProps & { view: SharedValue<Camera> }) {
  const { far, near, clouds } = useMemo(() => {
    const clouds = Skia.PathBuilder.Make()
    const spare = OUT_X * CLOUD * 1.2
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
      far: ridge(width, height, ground - 26, FAR, [
        [70, 130, 0.6],
        [26, 47, 2]
      ]),
      near: ridge(width, height, ground - 4, NEAR, [
        [44, 90, 3.4],
        [14, 31, 1]
      ]),
      clouds: clouds.build()
    }
  }, [width, height, ground])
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

const REACH = OUT_X + 1500
const DEEP = 3000
// Grass and trees are drawn in stretches, so only those in the window cost anything
const STRETCH = 700

/** What the archers stand on, and the wall between them, in world units */
export const Terrain = memo(function Terrain({ arena, scenery }: { arena: Arena; scenery: Scenery }) {
  const { soil, edge, stretches } = useMemo(() => {
    const soil = Skia.PathBuilder.Make().moveTo(-REACH, DEEP)
    const edge = Skia.PathBuilder.Make().moveTo(-REACH, groundY(arena, -REACH))
    for (let x = -REACH; x <= REACH; x += 10) {
      soil.lineTo(x, groundY(arena, x))
      edge.lineTo(x, groundY(arena, x))
    }
    const stretches = Array.from({ length: Math.ceil((REACH * 2) / STRETCH) }, (_, n) => {
      const tufts = Skia.PathBuilder.Make()
      const trees = Skia.PathBuilder.Make()
      const start = -REACH + n * STRETCH
      // Spread by a fixed stride that never lines up, so they look scattered and never move
      for (let i = 0; i < 30; i++) {
        const x = start + ((i * 137.5) % STRETCH)
        const y = groundY(arena, x)
        const tall = 4 + ((i * 7) % 5)
        tufts
          .moveTo(x - 3, y)
          .lineTo(x - 4.5, y - tall * 0.8)
          .moveTo(x, y)
          .lineTo(x + 0.5, y - tall)
          .moveTo(x + 3, y)
          .lineTo(x + 5, y - tall * 0.7)
      }
      // Pines behind the archers, to see the distance go by. Nothing hits them.
      for (let i = 0; i < 2 + ((n * 5) % 4); i++) {
        const x = start + ((n * 211 + i * 263.3) % STRETCH)
        const y = groundY(arena, x) + 4
        const tall = 90 + ((n * 37 + i * 53) % 90)
        const half = tall * 0.24
        trees
          .moveTo(x - 4, y)
          .lineTo(x - 4, y - tall * 0.3)
          .lineTo(x + 4, y - tall * 0.3)
          .lineTo(x + 4, y)
          .close()
        for (const [low, high, size] of [
          [0.18, 0.62, 1],
          [0.42, 0.82, 0.8],
          [0.64, 1, 0.58]
        ])
          trees
            .moveTo(x - half * size, y - tall * low)
            .lineTo(x, y - tall * high)
            .lineTo(x + half * size, y - tall * low)
            .close()
      }
      return { tufts: tufts.build(), trees: trees.build() }
    })
    return { soil: soil.lineTo(REACH, DEEP).close().build(), edge: edge.build(), stretches }
  }, [arena])
  const wall = wallRect(arena)
  const courses = useMemo(() => {
    const path = Skia.PathBuilder.Make()
    if (!wall) return path.build()
    const rows = Math.round(wall.height / 13)
    for (let row = 0; row < rows; row++) {
      const y = wall.y + (wall.height / rows) * row
      if (row > 0) path.moveTo(wall.x + 1, y).lineTo(wall.x + wall.width - 1, y)
      const x = wall.x + wall.width * (row % 2 ? 0.32 : 0.66)
      path.moveTo(x, y).lineTo(x, y + wall.height / rows)
    }
    return path.build()
  }, [wall])
  return (
    <Group>
      {stretches.map(({ trees }, i) => (
        <Path key={i} path={trees} color={scenery.ground} opacity={0.6} />
      ))}
      {wall ? (
        <Group>
          <RoundedRect x={wall.x} y={wall.y} width={wall.width} height={wall.height + 6} r={3} color={scenery.wall} />
          <Path path={courses} style='stroke' strokeWidth={1.4} color={scenery.wallLine} />
        </Group>
      ) : null}
      {stretches.map(({ tufts }, i) => (
        <Path key={i} path={tufts} style='stroke' strokeWidth={1.6} strokeCap='round' color={scenery.edge} />
      ))}
      <Path path={soil}>
        <LinearGradient start={vec(0, -400)} end={vec(0, 260)} colors={[scenery.ground, scenery.soil]} />
      </Path>
      <Path path={edge} style='stroke' strokeWidth={3} strokeJoin='round' color={scenery.edge} />
    </Group>
  )
})
