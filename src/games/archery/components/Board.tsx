import { Canvas, Circle, DashPathEffect, Group, Line, Path, Skia, useClock, vec } from '@shopify/react-native-skia'
import { memo, useEffect, useMemo, useRef } from 'react'
import { type SharedValue, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'

import { Hills } from '../../shared/Hills'
import { FALL_FPS } from '../../shared/ragdoll'
import { sceneryFor } from '../../shared/scenery'
import { Sky } from '../../shared/Sky'
import { type Camera, groundLine, onArcher, onArrow } from '../camera'
import { groundY } from '../engine/arena'
import { CANCEL_PULL, OUT_X } from '../engine/constants'
import { aimFrom, arrowAngle, arrowAt, hits, isCancel, launch } from '../engine/flight'
import { JOINTS, poseOf } from '../engine/pose'
import type { Duel, Shot, StuckArrow, Vec } from '../engine/types'
import { ArcherFigure, ARROW_LENGTH } from './ArcherFigure'
import { Terrain } from './Landscape'

export interface BoardProps {
  width: number
  height: number
  dark: boolean
  duel: Duel
  colors: Record<1 | 2, string>
  // The turn's archer has the bow up, for a person or the CPU
  aiming: boolean
  // The finger's drag, in points, and where it began. The CPU draws its bow through the same value.
  pull: SharedValue<Vec>
  touch: SharedValue<Vec | null>
  // Seconds of the flight drawn ahead of the bow: none with the aim guide off
  guide: number
  // The arrow in the air, or the one that just landed
  shot: Shot | null
  landed: boolean
  flight: SharedValue<number>
  // Seconds since it landed
  since: SharedValue<number>
  fall: number[][] | null
}

const GUIDE_DOTS = 7
// Across to the other archer when the turn passes, slow enough to feel how far it is, and along with a step
const PAN_MS = 700
const STEP_MS = 160

/** An arrow with its tip at `at` */
function addArrow(path: ReturnType<typeof Skia.PathBuilder.Make>, at: Vec, angle: number) {
  'worklet'
  const ux = Math.cos(angle)
  const uy = Math.sin(angle)
  const nock = { x: at.x - ux * ARROW_LENGTH, y: at.y - uy * ARROW_LENGTH }
  path.moveTo(nock.x, nock.y).lineTo(at.x, at.y)
  for (const side of [1, -1]) path.moveTo(at.x, at.y).lineTo(at.x - ux * 7 - uy * 3.5 * side, at.y - uy * 7 + ux * 3.5 * side)
}
function addFletching(path: ReturnType<typeof Skia.PathBuilder.Make>, at: Vec, angle: number) {
  'worklet'
  const ux = Math.cos(angle)
  const uy = Math.sin(angle)
  for (const back of [ARROW_LENGTH, ARROW_LENGTH - 5]) {
    const x = at.x - ux * back
    const y = at.y - uy * back
    for (const side of [1, -1]) path.moveTo(x + ux * 4, y + uy * 4).lineTo(x - ux * 2 - uy * 5 * side, y - uy * 2 + ux * 5 * side)
  }
}

const StuckArrows = memo(function StuckArrows({ duel, colors, shaft }: { duel: Duel; colors: Record<1 | 2, string>; shaft: string }) {
  const { shafts, fletching } = useMemo(() => {
    const shafts = Skia.PathBuilder.Make()
    const fletching = { 1: Skia.PathBuilder.Make(), 2: Skia.PathBuilder.Make() }
    const place = (arrow: StuckArrow): Vec => {
      const owner = arrow.inSeat && duel.archers[arrow.inSeat]
      const feet = owner ? { x: owner.x, y: groundY(duel.arena, owner.x) } : { x: 0, y: 0 }
      // A little way in
      return { x: feet.x + arrow.x + Math.cos(arrow.angle) * 6, y: feet.y + arrow.y + Math.sin(arrow.angle) * 6 }
    }
    for (const arrow of duel.arrows) {
      addArrow(shafts, place(arrow), arrow.angle)
      addFletching(fletching[arrow.seat], place(arrow), arrow.angle)
    }
    return { shafts: shafts.build(), fletching: { 1: fletching[1].build(), 2: fletching[2].build() } }
  }, [duel])
  return (
    <Group>
      <Path path={shafts} style='stroke' strokeWidth={2.4} strokeCap='round' color={shaft} />
      <Path path={fletching[1]} style='stroke' strokeWidth={2} strokeCap='round' color={colors[1]} />
      <Path path={fletching[2]} style='stroke' strokeWidth={2} strokeCap='round' color={colors[2]} />
    </Group>
  )
})

// Where the arrow is t seconds after it landed: still, or in an archer going down with it
function tipAfter(shot: Shot, fall: number[][] | null, since: number): Vec {
  'worklet'
  if (!fall) return shot.end
  const joint = JOINTS.indexOf(shot.outcome === 'head' ? 'head' : 'shoulder') * 2
  const frame = fall[Math.min(fall.length - 1, Math.floor(since * FALL_FPS))]
  return { x: shot.end.x + frame[joint] - fall[0][joint], y: shot.end.y + frame[joint + 1] - fall[0][joint + 1] }
}

function FlyingArrow({ shot, color, shaft, landed, flight, since, fall }: { shot: Shot; color: string; shaft: string } & Pick<BoardProps, 'landed' | 'flight' | 'since' | 'fall'>) {
  const { origin, velocity, wind } = shot
  const at = useDerivedValue(() => {
    const t = Math.min(flight.get(), shot.duration)
    return landed ? { tip: tipAfter(shot, fall, since.get()), angle: shot.endAngle } : { tip: arrowAt(origin, velocity, wind, t), angle: arrowAngle(velocity, wind, t) }
  })
  const shaftPath = useDerivedValue(() => {
    const path = Skia.PathBuilder.Make()
    addArrow(path, at.get().tip, at.get().angle)
    return path.build()
  })
  const fletching = useDerivedValue(() => {
    const path = Skia.PathBuilder.Make()
    addFletching(path, at.get().tip, at.get().angle)
    return path.build()
  })
  const trail = useDerivedValue(() => {
    const path = Skia.PathBuilder.Make()
    if (landed) return path.build()
    const now = Math.min(flight.get(), shot.duration)
    const from = arrowAt(origin, velocity, wind, Math.max(0, now - 0.22))
    path.moveTo(from.x, from.y)
    for (let i = 1; i <= 8; i++) {
      const p = arrowAt(origin, velocity, wind, Math.max(0, now - 0.22 + (0.22 * i) / 8))
      path.lineTo(p.x, p.y)
    }
    return path.build()
  })
  return (
    <Group>
      <Path path={trail} style='stroke' strokeWidth={5} strokeCap='round' color={color} opacity={0.55} />
      <Path path={shaftPath} style='stroke' strokeWidth={2.6} strokeCap='round' color={shaft} />
      <Path path={fletching} style='stroke' strokeWidth={2.2} strokeCap='round' color={color} />
    </Group>
  )
}

const BITS = 16
const BURST_S = 0.8

/** What flies up where an arrow lands: paint off an archer, dirt off the ground */
function Burst({ shot, color, since }: { shot: Shot; color: string; since: SharedValue<number> }) {
  const path = useDerivedValue(() => {
    const t = since.get()
    const bits = Skia.PathBuilder.Make()
    if (t >= BURST_S) return bits.build()
    const onArcher = hits(shot.outcome)
    for (let i = 0; i < BITS; i++) {
      // Scattered by index, so the same shot always bursts the same way
      const spin = Math.sin(i * 78.233) * 43758.5453
      const random = spin - Math.floor(spin)
      const angle = onArcher ? (i / BITS) * Math.PI * 2 : -Math.PI * (0.15 + 0.7 * random)
      const speed = (onArcher ? 110 : 70) * (0.5 + random)
      const x = shot.end.x + Math.cos(angle) * speed * t
      const y = shot.end.y + Math.sin(angle) * speed * t + 260 * t * t
      bits.addCircle(x, y, (onArcher ? 3.6 : 2.4) * (0.5 + random) * (1 - t / BURST_S))
    }
    return bits.build()
  })
  return <Path path={path} color={color} />
}

function Leaves({ wind, width, height, color }: { wind: number; width: number; height: number; color: string }) {
  const clock = useClock()
  const path = useDerivedValue(() => {
    const t = clock.get() / 1000
    const streaks = Skia.PathBuilder.Make()
    const speed = wind * 2.2
    const span = width + 80
    for (let i = 0; i < 9; i++) {
      const drift = (i * 0.618 * span + speed * (0.7 + (i % 3) * 0.25) * t) % span
      const x = (drift < 0 ? drift + span : drift) - 40
      const y = height * (0.2 + ((i * 0.37) % 0.62)) + Math.sin(t * 1.3 + i * 2) * 9
      const length = (wind > 0 ? 1 : -1) * (5 + Math.abs(wind) * 0.23)
      streaks.moveTo(x, y).quadTo(x + length / 2, y - 3 * Math.sin(t * 2 + i), x + length, y)
    }
    return streaks.build()
  })
  return <Path path={path} style='stroke' strokeWidth={2} strokeCap='round' color={color} />
}

/** The whole picture, everything in it moved on the UI thread. Only ever imported through BoardScene, which loads Skia first on the web. */
export function Board({ width, height, dark, duel, colors, aiming, pull, touch, guide, shot, landed, flight, since, fall }: BoardProps) {
  const scenery = sceneryFor(dark)
  const still = useReducedMotion()
  const ground = groundLine(height)
  const { arena, archers, turn, wind } = duel
  const shooter = archers[turn]

  const { x: homeX, y: homeY, scale } = onArcher(shooter, arena, width, height)
  const cameraX = useSharedValue(homeX)
  const cameraY = useSharedValue(homeY)
  // How many arrows the round had seen when the camera last came to an archer
  const seen = useRef(0)
  useEffect(() => {
    if (shot) {
      // Where the flight leaves it, for the next archer's view to start from
      if (!landed) return
      const end = onArrow({ x: homeX, y: homeY, scale }, shot, arena, ground, still, shot.duration)
      cameraX.set(end.x)
      cameraY.set(end.y)
      return
    }
    // A new round starts on its archer, somewhere else entirely
    const duration = still || (duel.turns === 0 && seen.current !== 0) ? 0 : seen.current === duel.turns ? STEP_MS : PAN_MS
    seen.current = duel.turns
    cameraX.set(withTiming(homeX, { duration }))
    cameraY.set(withTiming(homeY, { duration }))
  }, [shot, landed, homeX, homeY, scale, arena, ground, still, duel.turns, cameraX, cameraY])
  const view = useDerivedValue<Camera>(() => {
    if (shot) return onArrow({ x: homeX, y: homeY, scale }, shot, arena, ground, still, Math.min(flight.get(), shot.duration))
    return { x: cameraX.get(), y: cameraY.get(), scale }
  })

  // A knock as it lands in someone, gone in a third of a second
  const jolt = !still && landed && shot && hits(shot.outcome) ? (fall ? 9 : 5) : 0
  const camera = useDerivedValue(() => {
    const t = since.get()
    const shake = t < 0.33 ? jolt * (1 - t / 0.33) : 0
    const { x, y, scale } = view.get()
    return [{ translateX: width / 2 - x * scale + shake * Math.sin(t * 95) }, { translateY: ground - y * scale + shake * Math.cos(t * 80) * 0.6 }, { scale }]
  })

  const feetY = groundY(arena, shooter.x)
  const dots = useDerivedValue(() => {
    const path = Skia.PathBuilder.Make()
    const { x, y } = pull.get()
    if (!aiming || guide === 0 || isCancel(x, y)) return path.build()
    const aim = aimFrom(x, y, shooter.facing, shooter.ducking)
    const { bowHand } = poseOf({ facing: shooter.facing, duck: shooter.ducking ? 1 : 0, angle: aim.angle, draw: 1 })
    const from = { x: shooter.x + bowHand.x, y: feetY + bowHand.y }
    const velocity = launch(aim, shooter.facing, shooter.armHit)
    for (let i = 1; i <= GUIDE_DOTS; i++) {
      const p = arrowAt(from, velocity, wind, (guide * i) / GUIDE_DOTS)
      path.addCircle(p.x, p.y, 3 - (i / GUIDE_DOTS) * 1.6)
    }
    return path.build()
  })

  const before = duel.last[turn]
  const traced = useMemo(() => {
    if (!before || guide === 0) return null
    const path = Skia.PathBuilder.Make().moveTo(before.origin.x, before.origin.y)
    for (let i = 1; i <= 120; i++) {
      const p = arrowAt(before.origin, before.velocity, before.wind, (before.duration * i) / 120)
      path.lineTo(p.x, p.y)
    }
    return path.build()
  }, [before, guide])

  // The pull itself, under the finger: how far, and the ring inside which letting go lets the string down
  const pullFrom = useDerivedValue(() => touch.get() ?? vec(-99, -99))
  const pullTo = useDerivedValue(() => {
    const from = touch.get()
    return from ? vec(from.x + pull.get().x, from.y + pull.get().y) : vec(-99, -99)
  })

  const hitSeat = landed && shot && hits(shot.outcome) ? (shot.seat === 1 ? 2 : 1) : null
  const splash = shot && (shot.outcome === 'ground' ? scenery.edge : shot.outcome === 'wall' ? scenery.wall : colors[shot.seat === 1 ? 2 : 1])
  // Already standing in the ground, wall or foot, among the others (duel.arrows)
  const counted = landed && shot && (shot.outcome === 'ground' || shot.outcome === 'wall' || shot.outcome === 'pin')

  return (
    <Canvas style={{ width, height }}>
      <Sky width={width} height={height} ground={ground} scenery={scenery} />
      <Hills width={width} height={height} ground={ground} scenery={scenery} view={view} reach={OUT_X} />
      {wind !== 0 && !still ? <Leaves wind={wind} width={width} height={ground} color={scenery.leaf} /> : null}
      <Group transform={camera}>
        <Terrain arena={arena} scenery={scenery} />
        {aiming && traced ? (
          <Path path={traced} style='stroke' strokeWidth={2} color={colors[turn]} opacity={0.45}>
            <DashPathEffect intervals={[5, 7]} />
          </Path>
        ) : null}
        <StuckArrows duel={duel} colors={colors} shaft={scenery.shaft} />
        {([1, 2] as const).map((seat) => (
          <ArcherFigure key={seat} archer={archers[seat]} arena={arena} color={colors[seat]} scenery={scenery} aiming={aiming && turn === seat} pull={pull} held={shot?.seat === seat ? shot.aim.angle : null} hit={hitSeat === seat} since={since} fall={hitSeat === seat ? fall : null} />
        ))}
        {shot && !counted ? <FlyingArrow shot={shot} color={colors[shot.seat]} shaft={scenery.shaft} landed={landed} flight={flight} since={since} fall={fall} /> : null}
        {shot && landed && splash && shot.outcome !== 'out' ? <Burst shot={shot} color={splash} since={since} /> : null}
        <Path path={dots} color={scenery.ink} opacity={0.85} />
      </Group>
      <Line p1={pullFrom} p2={pullTo} color={scenery.ink} opacity={0.35} strokeWidth={3} strokeCap='round' />
      <Circle c={pullFrom} r={CANCEL_PULL} color={scenery.ink} opacity={0.3} style='stroke' strokeWidth={1.5} />
      <Circle c={pullTo} r={11} color={scenery.ink} opacity={0.5} />
    </Canvas>
  )
}
