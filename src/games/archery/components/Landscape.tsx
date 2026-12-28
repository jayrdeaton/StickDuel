import { Group, LinearGradient, Path, RoundedRect, Skia, vec } from '@shopify/react-native-skia'
import { memo, useMemo } from 'react'

import type { Scenery } from '../../shared/scenery'
import { groundY, wallRect } from '../engine/arena'
import { OUT_X } from '../engine/constants'
import type { Arena } from '../engine/types'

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
