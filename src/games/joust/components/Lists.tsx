import { Group, LinearGradient, Path, Rect, Skia, vec } from '@shopify/react-native-skia'
import { memo, useMemo } from 'react'

import type { Scenery } from '../../shared/scenery'

// Past where either rider starts, with some to spare behind them
export const LISTS_X = 2400
const DEEP = 900

/** The tents and flags behind the lists, in the riders' colors, each side's at its own end */
export const Tents = memo(function Tents({ colors, scenery }: { colors: Record<1 | 2, string>; scenery: Scenery }) {
  const { sides, poles, stripes } = useMemo(() => {
    const sides = [-1, 1].map((side) => {
      const path = Skia.PathBuilder.Make()
      for (let i = 0; i < 9; i++) {
        const x = side * (150 + i * 262 + ((i * 97) % 60))
        const tall = 96 + ((i * 41) % 44)
        const half = 44 + ((i * 23) % 18)
        path
          .moveTo(x - half, 0)
          .lineTo(x - half * 0.92, -tall * 0.48)
          .lineTo(x, -tall)
          .lineTo(x + half * 0.92, -tall * 0.48)
          .lineTo(x + half, 0)
          .close()
          // Its flag, and one on a pole of its own
          .moveTo(x, -tall - 24)
          .lineTo(x + 20, -tall - 18)
          .lineTo(x, -tall - 12)
          .close()
        const pole = x + side * 128
        path
          .moveTo(pole, -128)
          .lineTo(pole + 30, -117)
          .lineTo(pole, -106)
          .close()
      }
      return path.build()
    })
    const poles = Skia.PathBuilder.Make()
    const stripes = Skia.PathBuilder.Make()
    for (const side of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const x = side * (150 + i * 262 + ((i * 97) % 60))
        const tall = 96 + ((i * 41) % 44)
        const half = 44 + ((i * 23) % 18)
        poles.moveTo(x, -tall).lineTo(x, -tall - 24)
        poles.moveTo(x + side * 128, 0).lineTo(x + side * 128, -128)
        for (const [from, to] of [
          [-0.55, -0.22],
          [0.22, 0.55]
        ])
          stripes
            .moveTo(x + half * from, 0)
            .lineTo(x + half * from * 0.92, -tall * 0.48)
            .lineTo(x, -tall)
            .lineTo(x + half * to * 0.92, -tall * 0.48)
            .lineTo(x + half * to, 0)
            .close()
      }
    return { sides, poles: poles.build(), stripes: stripes.build() }
  }, [])
  return (
    <Group opacity={0.72}>
      <Path path={poles} style='stroke' strokeWidth={3} color={scenery.shaft} />
      <Path path={sides[0]} color={colors[1]} />
      <Path path={sides[1]} color={colors[2]} />
      <Path path={stripes} color={scenery.orb} opacity={0.75} />
    </Group>
  )
})

/** The rail down the middle, which keeps the horses apart */
export const Rail = memo(function Rail({ scenery }: { scenery: Scenery }) {
  const posts = useMemo(() => {
    const path = Skia.PathBuilder.Make()
    for (let x = -LISTS_X; x <= LISTS_X; x += 75) path.moveTo(x, 4).lineTo(x, -37)
    return path.build()
  }, [])
  return (
    <Group>
      <Path path={posts} style='stroke' strokeWidth={5} color={scenery.wallLine} />
      <Rect x={-LISTS_X} y={-38} width={LISTS_X * 2} height={9} color={scenery.wall} />
    </Group>
  )
})

/** The turf, and grass going by to show how fast */
export const Turf = memo(function Turf({ scenery }: { scenery: Scenery }) {
  const tufts = useMemo(() => {
    const path = Skia.PathBuilder.Make()
    for (let i = 0; i < 300; i++) {
      const x = -LISTS_X + i * 16 + ((i * 7) % 11)
      const y = i % 3 === 0 ? 3 : 14 + ((i * 29) % 90)
      const tall = 4 + ((i * 7) % 5)
      path
        .moveTo(x - 3, y)
        .lineTo(x - 4.5, y - tall * 0.8)
        .moveTo(x, y)
        .lineTo(x + 0.5, y - tall)
        .moveTo(x + 3, y)
        .lineTo(x + 5, y - tall * 0.7)
    }
    return path.build()
  }, [])
  return (
    <Group>
      <Rect x={-LISTS_X} y={0} width={LISTS_X * 2} height={DEEP}>
        <LinearGradient start={vec(0, 0)} end={vec(0, 260)} colors={[scenery.ground, scenery.soil]} />
      </Rect>
      <Rect x={-LISTS_X} y={-1.5} width={LISTS_X * 2} height={3} color={scenery.edge} />
      <Path path={tufts} style='stroke' strokeWidth={1.6} strokeCap='round' color={scenery.edge} />
    </Group>
  )
})
