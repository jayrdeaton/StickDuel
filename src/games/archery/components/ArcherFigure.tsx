import { Circle, Group, Path, Skia } from '@shopify/react-native-skia'
import { useEffect } from 'react'
import { type SharedValue, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated'

import { FALL_FPS } from '../../shared/ragdoll'
import type { Scenery } from '../../shared/scenery'
import { groundY } from '../engine/arena'
import { aimFrom } from '../engine/flight'
import { HEAD_RADIUS, JOINTS, LIMB_WIDTH, type Pose, poseOf, REST_ANGLE } from '../engine/pose'
import type { Archer, Arena, Vec } from '../engine/types'

export const ARROW_LENGTH = 38
const BOW_HALF = 25
const FLINCH_S = 0.45
const AT_REST: Vec = { x: 0, y: 0 }

export interface ArcherFigureProps {
  archer: Archer
  arena: Arena
  color: string
  scenery: Scenery
  // Whose turn it is, with the bow following `pull`
  aiming: boolean
  pull: SharedValue<Vec>
  // The angle just shot at, held until the arrow lands
  held: number | null
  // The last arrow went into them, and seconds since it did
  hit: boolean
  since: SharedValue<number>
  // Going down: every joint, frame by frame
  fall: number[][] | null
}

/** One archer and their bow, drawn from the skeleton the arrows are tested against (engine/pose.ts) */
export function ArcherFigure({ archer, arena, color, scenery, aiming, pull, held, hit, since, fall }: ArcherFigureProps) {
  const x = useSharedValue(archer.x)
  const duck = useSharedValue(archer.ducking ? 1 : 0)
  useEffect(() => {
    x.set(withTiming(archer.x, { duration: 160 }))
  }, [archer.x, x])
  useEffect(() => {
    duck.set(withTiming(archer.ducking ? 1 : 0, { duration: 180 }))
  }, [archer.ducking, duck])

  const { facing, ducking } = archer
  const drawn = useDerivedValue(() => {
    const at = aiming ? pull.get() : AT_REST
    if (at.x === 0 && at.y === 0) return { angle: held ?? REST_ANGLE, power: 0 }
    return aimFrom(at.x, at.y, facing, ducking)
  })

  const pose = useDerivedValue<Pose>(() => {
    if (fall) {
      const frame = fall[Math.min(fall.length - 1, Math.floor(since.get() * FALL_FPS))]
      const joints = {} as Pose
      for (let i = 0; i < JOINTS.length; i++) joints[JOINTS[i]] = { x: frame[i * 2], y: frame[i * 2 + 1] }
      return joints
    }
    const flinch = hit && since.get() < FLINCH_S ? Math.sin((since.get() / FLINCH_S) * Math.PI) : 0
    const joints = poseOf({ facing, duck: duck.get(), angle: drawn.get().angle, draw: drawn.get().power, flinch })
    const feetX = x.get()
    const feetY = groundY(arena, feetX)
    for (const joint of JOINTS) joints[joint] = { x: joints[joint].x + feetX, y: joints[joint].y + feetY }
    return joints
  })

  const body = useDerivedValue(() => {
    const p = pose.get()
    return Skia.PathBuilder.Make().moveTo(p.head.x, p.head.y).lineTo(p.shoulder.x, p.shoulder.y).lineTo(p.hip.x, p.hip.y).moveTo(p.shoulder.x, p.shoulder.y).lineTo(p.bowElbow.x, p.bowElbow.y).lineTo(p.bowHand.x, p.bowHand.y).moveTo(p.shoulder.x, p.shoulder.y).lineTo(p.drawElbow.x, p.drawElbow.y).lineTo(p.drawHand.x, p.drawHand.y).moveTo(p.frontFoot.x, p.frontFoot.y).lineTo(p.frontKnee.x, p.frontKnee.y).lineTo(p.hip.x, p.hip.y).lineTo(p.backKnee.x, p.backKnee.y).lineTo(p.backFoot.x, p.backFoot.y).build()
  })
  const headX = useDerivedValue(() => pose.get().head.x)
  const headY = useDerivedValue(() => pose.get().head.y)

  // The bow stands across the arm that holds it, its tips bending back as the string's drawn
  const bow = useDerivedValue(() => {
    const { bowElbow, bowHand } = pose.get()
    const reach = Math.hypot(bowHand.x - bowElbow.x, bowHand.y - bowElbow.y) || 1
    const ux = (bowHand.x - bowElbow.x) / reach
    const uy = (bowHand.y - bowElbow.y) / reach
    const bend = 8 + 7 * drawn.get().power
    const half = BOW_HALF - 3 * drawn.get().power
    const tip = (side: 1 | -1) => ({ x: bowHand.x - ux * bend - uy * half * side, y: bowHand.y - uy * bend + ux * half * side })
    return { top: tip(1), bottom: tip(-1), hand: bowHand, ux, uy }
  })
  const bowPath = useDerivedValue(() => {
    const { top, bottom, hand, ux, uy } = bow.get()
    const swell = 9
    return Skia.PathBuilder.Make()
      .moveTo(top.x, top.y)
      .quadTo((top.x + hand.x) / 2 + ux * swell, (top.y + hand.y) / 2 + uy * swell, hand.x, hand.y)
      .quadTo((bottom.x + hand.x) / 2 + ux * swell, (bottom.y + hand.y) / 2 + uy * swell, bottom.x, bottom.y)
      .build()
  })
  const string = useDerivedValue(() => {
    const { top, bottom } = bow.get()
    const path = Skia.PathBuilder.Make().moveTo(top.x, top.y)
    const { drawHand } = pose.get()
    if (drawn.get().power > 0 && !fall) path.lineTo(drawHand.x, drawHand.y)
    return path.lineTo(bottom.x, bottom.y).build()
  })
  const nocked = useDerivedValue(() => {
    const path = Skia.PathBuilder.Make()
    if (!aiming || fall) return path.build()
    const { ux, uy } = bow.get()
    const { drawHand } = pose.get()
    return path
      .moveTo(drawHand.x, drawHand.y)
      .lineTo(drawHand.x + ux * ARROW_LENGTH, drawHand.y + uy * ARROW_LENGTH)
      .build()
  })

  return (
    <Group>
      <Path path={body} style='stroke' strokeWidth={LIMB_WIDTH + 4} strokeCap='round' strokeJoin='round' color={scenery.outline} />
      <Circle cx={headX} cy={headY} r={HEAD_RADIUS + 2} color={scenery.outline} />
      <Path path={nocked} style='stroke' strokeWidth={2.4} strokeCap='round' color={scenery.shaft} />
      <Path path={string} style='stroke' strokeWidth={1.2} strokeJoin='round' color={scenery.ink} opacity={0.75} />
      <Path path={body} style='stroke' strokeWidth={LIMB_WIDTH} strokeCap='round' strokeJoin='round' color={color} />
      <Circle cx={headX} cy={headY} r={HEAD_RADIUS} color={color} />
      <Path path={bowPath} style='stroke' strokeWidth={4} strokeCap='round' color={scenery.shaft} />
    </Group>
  )
}
