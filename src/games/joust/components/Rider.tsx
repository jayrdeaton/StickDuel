import { Circle, Group, Path, Skia } from '@shopify/react-native-skia'
import type { Seat } from '@tastic/shell'
import { useEffect } from 'react'
import { type SharedValue, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated'

import { FALL_FPS } from '../../shared/ragdoll'
import type { Scenery } from '../../shared/scenery'
import { HEIGHTS, LANCE_S, PACES, RAMP_S, SHIELD_S, SLOW_S } from '../engine/constants'
import { facingOf, short, travelled } from '../engine/pass'
import { HEAD_RADIUS, HORSE_WIDTHS, horseLines, horsePose, LIMB_WIDTH, RIDER_JOINTS, type RiderJoint, riderLines, riderPose, SHIELD_EDGE, SHIELD_FACE } from '../engine/pose'
import type { Blow, Pace, Rider, Vec } from '../engine/types'

export interface RiderFigureProps {
  seat: Seat
  rider: Rider
  pace: Pace
  color: string
  scenery: Scenery
  clock: SharedValue<number>
  // How their own lance fared, once they've met
  blow: Blow | null
  // Out of the saddle: every joint, frame by frame
  fall: number[][] | null
}

function addLine(path: ReturnType<typeof Skia.PathBuilder.Make>, points: Vec[]) {
  'worklet'
  path.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length; i++) path.lineTo(points[i].x, points[i].y)
}

/** Everything of a horse and rider that moves. Worked out once, however many times it's drawn. */
export function useRiderPaths({ seat, rider, pace, clock, blow, fall }: Omit<RiderFigureProps, 'color' | 'scenery'>) {
  const facing = facingOf(seat)
  const height = HEIGHTS.indexOf(rider.shield)
  const aimed = rider.lance ? HEIGHTS.indexOf(rider.lance.height) : null
  const shield = useSharedValue(height)
  const lance = useSharedValue(aimed === null ? 0 : 1)
  const aim = useSharedValue(aimed ?? 1)
  useEffect(() => {
    shield.set(withTiming(height, { duration: SHIELD_S * 1000 }))
  }, [height, shield])
  useEffect(() => {
    if (aimed !== null) aim.set(aimed)
    // Straight back up between passes, out of sight
    lance.set(aimed === null ? 0 : withTiming(1, { duration: LANCE_S * 1000 }))
  }, [aimed, aim, lance])

  // A lance that found anything has snapped
  const broken = blow !== null && (blow.verdict === 'hit' || blow.verdict === 'blocked')
  const pose = useDerivedValue(() => {
    const t = clock.get()
    const { seconds } = PACES[pace]
    const x = -facing * short(pace, t)
    const run = t <= seconds ? Math.min(1, t / RAMP_S) : Math.exp((seconds - t) / SLOW_S)
    const horse = horsePose({ facing, gone: travelled(pace, t), run })
    const mounted = riderPose({ facing, shield: shield.get(), lance: lance.get(), aim: aim.get(), lift: horse.lift })
    if (!fall) return { x, horse, rider: mounted, riderX: x }
    const frame = fall[Math.min(fall.length - 1, Math.floor(Math.max(0, t - seconds) * FALL_FPS))]
    const joints = {} as Record<RiderJoint, Vec>
    for (let i = 0; i < RIDER_JOINTS.length; i++) joints[RIDER_JOINTS[i]] = { x: frame[i * 2], y: frame[i * 2 + 1] }
    return { x, horse, rider: { ...mounted, ...joints }, riderX: 0 }
  })

  const horse = useDerivedValue(() => {
    const { strokes, cloth } = horseLines(pose.get().horse, facing)
    const [legs, neck, trunk] = strokes.map((lines) => {
      const path = Skia.PathBuilder.Make()
      for (const line of lines) addLine(path, line)
      return path.build()
    })
    const cover = Skia.PathBuilder.Make()
    addLine(cover, cloth)
    return { legs, neck, trunk, cloth: cover.close().build() }
  })
  const legs = useDerivedValue(() => horse.get().legs)
  const neck = useDerivedValue(() => horse.get().neck)
  const trunk = useDerivedValue(() => horse.get().trunk)
  const cloth = useDerivedValue(() => horse.get().cloth)
  const body = useDerivedValue(() => {
    const path = Skia.PathBuilder.Make()
    for (const line of riderLines(pose.get().rider)) addLine(path, line)
    return path.build()
  })
  const headX = useDerivedValue(() => pose.get().rider.head.x)
  const headY = useDerivedValue(() => pose.get().rider.head.y)
  const lancePath = useDerivedValue(() => {
    const path = Skia.PathBuilder.Make()
    if (fall) return path.build()
    const { tip, butt } = pose.get().rider
    const whole = broken ? 0.5 : 1
    addLine(path, [butt, { x: butt.x + (tip.x - butt.x) * whole, y: butt.y + (tip.y - butt.y) * whole }])
    return path.build()
  })
  const shieldPath = useDerivedValue(() => {
    const { x, y } = pose.get().rider.shieldHand
    // Seen from the side, a little curved
    return Skia.PathBuilder.Make()
      .moveTo(x - 2 * facing, y - 14)
      .quadTo(x + 7 * facing, y, x - 2 * facing, y + 14)
      .build()
  })
  const horseAt = useDerivedValue(() => [{ translateX: pose.get().x }])
  const riderAt = useDerivedValue(() => [{ translateX: pose.get().riderX }])
  return { legs, neck, trunk, cloth, body, headX, headY, lancePath, shieldPath, horseAt, riderAt }
}

/** One horse and rider, drawn from the skeletons in engine/pose.ts */
export function RiderFigure({ paths, color, scenery }: { paths: ReturnType<typeof useRiderPaths>; color: string; scenery: Scenery }) {
  const { legs, neck, trunk, cloth, body, headX, headY, lancePath, shieldPath, horseAt, riderAt } = paths
  return (
    <Group style='stroke' strokeCap='round' strokeJoin='round'>
      <Group transform={horseAt}>
        <Group color={scenery.shaft}>
          <Path path={legs} strokeWidth={HORSE_WIDTHS[0]} />
          <Path path={neck} strokeWidth={HORSE_WIDTHS[1]} />
          <Path path={trunk} strokeWidth={HORSE_WIDTHS[2]} />
        </Group>
        <Path path={cloth} style='fill' color={color} />
        <Path path={cloth} strokeWidth={3} color={scenery.outline} />
      </Group>
      <Group transform={riderAt}>
        <Path path={body} strokeWidth={LIMB_WIDTH + 4} color={scenery.outline} />
        <Circle cx={headX} cy={headY} r={HEAD_RADIUS + 2} style='fill' color={scenery.outline} />
        <Path path={lancePath} strokeWidth={8} color={scenery.outline} />
        <Path path={lancePath} strokeWidth={4.5} color={scenery.ink} />
        <Path path={body} strokeWidth={LIMB_WIDTH} color={color} />
        <Circle cx={headX} cy={headY} r={HEAD_RADIUS} style='fill' color={color} />
        <Path path={shieldPath} strokeWidth={13} color={SHIELD_EDGE} />
        <Path path={shieldPath} strokeWidth={8} color={SHIELD_FACE} />
      </Group>
    </Group>
  )
}
