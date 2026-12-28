import { Circle, Group, LinearGradient, Path, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia'
import { memo, useMemo } from 'react'

import { groundY, wallRect } from '../engine/arena'
import { OUT_X } from '../engine/constants'
import type { Arena } from '../engine/types'
import type { Scenery } from '../scenery'

interface BackdropProps {
  width: number
  height: number
  ground: number
  scenery: Scenery
}

function ridge(width: number, bottom: number, base: number, waves: readonly [number, number, number][]) {
  const path = Skia.PathBuilder.Make().moveTo(0, bottom)
  for (let x = 0; x <= width + 8; x += 8) path.lineTo(x, base - waves.reduce((y, [size, length, shift]) => y + size * (0.5 + 0.5 * Math.sin(x / length + shift)), 0))
  return path
    .lineTo(width + 8, bottom)
    .close()
    .build()
}

/** The sky and two lines of hills, in the window's own points: they stay put as the camera moves */
export const Backdrop = memo(function Backdrop({ width, height, ground, scenery }: BackdropProps) {
  const far = useMemo(
    () =>
      ridge(width, height, ground - 26, [
        [70, 130, 0.6],
        [26, 47, 2]
      ]),
    [width, height, ground]
  )
  const near = useMemo(
    () =>
      ridge(width, height, ground - 4, [
        [44, 90, 3.4],
        [14, 31, 1]
      ]),
    [width, height, ground]
  )
  const orb = Math.min(width, height) * 0.085
  return (
    <Group>
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient start={vec(0, 0)} end={vec(0, ground)} colors={[...scenery.sky]} positions={[0, 0.6, 1]} />
      </Rect>
      <Circle cx={width * 0.72} cy={ground * 0.42} r={orb * 1.7} color={scenery.orb} opacity={0.14} />
      <Circle cx={width * 0.72} cy={ground * 0.42} r={orb} color={scenery.orb} opacity={0.95} />
      <Path path={far} color={scenery.far} />
      <Path path={near} color={scenery.near} />
    </Group>
  )
})

const REACH = OUT_X * 2.2
const DEEP = 2000

/** What the archers stand on, and the wall between them, in world units */
export const Terrain = memo(function Terrain({ arena, scenery }: { arena: Arena; scenery: Scenery }) {
  const { soil, edge, tufts } = useMemo(() => {
    const soil = Skia.PathBuilder.Make().moveTo(-REACH, DEEP)
    const edge = Skia.PathBuilder.Make().moveTo(-REACH, groundY(arena, -REACH))
    const tufts = Skia.PathBuilder.Make()
    for (let x = -REACH; x <= REACH; x += 6) {
      soil.lineTo(x, groundY(arena, x))
      edge.lineTo(x, groundY(arena, x))
    }
    // Spread by a fixed stride that never lines up, so they look scattered and never move
    for (let i = 0; i < 90; i++) {
      const x = -REACH + ((i * 137.5) % (REACH * 2))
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
    return { soil: soil.lineTo(REACH, DEEP).close().build(), edge: edge.build(), tufts: tufts.build() }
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
      {wall ? (
        <Group>
          <RoundedRect x={wall.x} y={wall.y} width={wall.width} height={wall.height + 6} r={3} color={scenery.wall} />
          <Path path={courses} style='stroke' strokeWidth={1.4} color={scenery.wallLine} />
        </Group>
      ) : null}
      <Path path={tufts} style='stroke' strokeWidth={1.6} strokeCap='round' color={scenery.edge} />
      <Path path={soil}>
        <LinearGradient start={vec(0, -120)} end={vec(0, 260)} colors={[scenery.ground, scenery.soil]} />
      </Path>
      <Path path={edge} style='stroke' strokeWidth={3} strokeJoin='round' color={scenery.edge} />
    </Group>
  )
})
