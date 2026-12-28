import { Canvas, Group, Path, Rect, rect, Skia } from '@shopify/react-native-skia'
import type { Seat } from '@tastic/shell'
import { type SharedValue, useDerivedValue, useReducedMotion } from 'react-native-reanimated'

import { Hills } from '../../shared/Hills'
import { type Scenery, sceneryFor } from '../../shared/scenery'
import { Sky } from '../../shared/Sky'
import { HEIGHTS, PACES } from '../engine/constants'
import { facingOf, short } from '../engine/pass'
import { heightY } from '../engine/pose'
import type { Clash, Pace, Riders } from '../engine/types'
import { halfView, scaleFor } from '../view'
import { LISTS_X, Rail, Tents, Turf } from './Lists'
import { RiderFigure, useRiderPaths } from './Rider'

export interface BoardProps {
  width: number
  height: number
  // The turf's line, down the window
  ground: number
  dark: boolean
  pace: Pace
  riders: Riders
  colors: Record<Seat, string>
  // Seconds into the charge, running on past the meeting
  clock: SharedValue<number>
  result: Clash | null
  falls: Partial<Record<Seat, number[][]>>
}

const BITS = 18
const BURST_S = 0.9
const DUST = 7

interface HalfProps extends Pick<BoardProps, 'width' | 'height' | 'ground' | 'pace' | 'clock' | 'colors'> {
  seat: Seat
  scale: number
  scenery: Scenery
  shake: SharedValue<{ x: number; y: number }>
  paths: Record<Seat, ReturnType<typeof useRiderPaths>>
  dust: SharedValue<ReturnType<ReturnType<typeof Skia.PathBuilder.Make>['build']>>
  splinters: SharedValue<ReturnType<ReturnType<typeof Skia.PathBuilder.Make>['build']>>
}

/** One rider's half of the window. Both draw the whole field, and once the riders are near they draw the same one. */
function Half({ seat, width, height, ground, pace, clock, colors, scale, scenery, shake, paths, dust, splinters }: HalfProps) {
  const view = useDerivedValue(() => halfView(seat, pace, clock.get(), width, scale))
  const camera = useDerivedValue(() => [{ translateX: width / 2 - view.get().x * scale + shake.get().x }, { translateY: ground + shake.get().y }, { scale }])
  return (
    <Group clip={rect(seat === 1 ? 0 : width / 2, 0, width / 2, height)}>
      <Hills width={width} height={height} ground={ground} scenery={scenery} view={view} reach={LISTS_X} />
      <Group transform={camera}>
        <Tents colors={colors} scenery={scenery} />
        <Turf scenery={scenery} />
        <RiderFigure paths={paths[2]} color={colors[2]} scenery={scenery} />
        <Rail scenery={scenery} />
        <RiderFigure paths={paths[1]} color={colors[1]} scenery={scenery} />
        <Path path={dust} color={scenery.leaf} opacity={0.5} />
        <Path path={splinters} color={scenery.ink} />
      </Group>
    </Group>
  )
}

/** The whole picture, everything in it moved on the UI thread. Only ever imported through BoardScene, which loads Skia first on the web. */
export function Board({ width, height, ground, dark, pace, riders, colors, clock, result, falls }: BoardProps) {
  const scenery = sceneryFor(dark)
  const still = useReducedMotion()
  const scale = scaleFor(width, ground)
  const { seconds } = PACES[pace]
  const paths = {
    1: useRiderPaths({ seat: 1, rider: riders[1], pace, clock, blow: result?.blows[1] ?? null, fall: falls[1] ?? null }),
    2: useRiderPaths({ seat: 2, rider: riders[2], pace, clock, blow: result?.blows[2] ?? null, fall: falls[2] ?? null })
  }

  // Kicked up behind each horse
  const dust = useDerivedValue(() => {
    const path = Skia.PathBuilder.Make()
    const t = clock.get()
    if (still || t <= 0.15) return path.build()
    for (const seat of [1, 2] as const)
      for (let i = 0; i < DUST; i++) {
        const age = ((t * 2.2 + i / DUST) % 1) * 0.45
        if (age > t || t - age > seconds + 0.4) continue
        const facing = facingOf(seat)
        path.addCircle(-facing * (short(pace, t - age) + 36), -5 - age * 34 * (0.6 + (i % 3) * 0.3), 2 + age * 17)
      }
    return path.build()
  })

  // What flies off each lance that found something, at the height it did
  const landed = ([1, 2] as const).flatMap((seat) => {
    const blow = result?.blows[seat]
    return blow?.height && (blow.verdict === 'hit' || blow.verdict === 'blocked') ? [{ facing: facingOf(seat), y: heightY(HEIGHTS.indexOf(blow.height)) }] : []
  })
  const splinters = useDerivedValue(() => {
    const path = Skia.PathBuilder.Make()
    const t = clock.get() - seconds
    if (t < 0 || t > BURST_S) return path.build()
    for (const { facing, y } of landed)
      for (let i = 0; i < BITS; i++) {
        // Scattered by index, so they never jump about
        const spin = Math.sin((i + 1) * 78.233) * 43758.5453
        const random = spin - Math.floor(spin)
        const angle = -Math.PI * (0.05 + 0.9 * (i / BITS))
        const speed = 90 + 190 * random
        const at = { x: facing * 48 + Math.cos(angle) * speed * t, y: y + Math.sin(angle) * speed * t + 330 * t * t }
        if (at.y > 0) continue
        const turn = i + t * (6 + 9 * random)
        const long = 3 + 7 * random
        const [ux, uy] = [Math.cos(turn), Math.sin(turn)]
        path
          .moveTo(at.x - ux * long, at.y - uy * long)
          .lineTo(at.x - uy * 1.6, at.y + ux * 1.6)
          .lineTo(at.x + ux * long, at.y + uy * long)
          .lineTo(at.x + uy * 1.6, at.y - ux * 1.6)
          .close()
      }
    return path.build()
  })

  const jolt = still || landed.length === 0 ? 0 : falls[1] || falls[2] ? 10 : 5
  const shake = useDerivedValue(() => {
    const t = clock.get() - seconds
    const by = t >= 0 && t < 0.35 ? jolt * (1 - t / 0.35) : 0
    return { x: by * Math.sin(t * 95), y: by * Math.cos(t * 80) * 0.6 }
  })
  // Between the halves until they're one picture
  const seam = useDerivedValue(() => Math.min(1, Math.abs(halfView(1, pace, clock.get(), width, scale).x) / 90))

  const half = { width, height, ground, pace, clock, colors, scale, scenery, shake, paths, dust, splinters }
  return (
    <Canvas style={{ width, height }}>
      <Sky width={width} height={height} ground={ground} scenery={scenery} />
      <Half seat={1} {...half} />
      <Half seat={2} {...half} />
      <Rect x={width / 2 - 2} y={0} width={4} height={ground + 18} color={scenery.ink} opacity={seam} />
    </Canvas>
  )
}
