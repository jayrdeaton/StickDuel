import type { Vec } from './types'

// The horse and rider's skeletons, offsets from the ground under the saddle. The board and the SVG pictures both draw these.
export const HEAD_RADIUS = 11
export const LIMB_WIDTH = 7
// Never the rider's own color: where it's held has to read at a glance
export const SHIELD_FACE = '#FFF1C9'
export const SHIELD_EDGE = '#16231B'
export const LANCE_LENGTH = 118

// Up the rider: 0 high, 1 middle, 2 low, and in between while a shield's on its way
const AIM_Y = [-131, -106, -84]
const HAND = { x: 14, y: -100 }
// How a lance is carried until it's lowered
const CARRIED = 1.25

export const RIDER_JOINTS = ['head', 'shoulder', 'hip', 'lanceElbow', 'lanceHand', 'shieldHand', 'knee', 'foot', 'backKnee', 'backFoot'] as const
export type RiderJoint = (typeof RIDER_JOINTS)[number]

export interface RiderInput {
  facing: 1 | -1
  // 0 high to 2 low
  shield: number
  // 0 carried to 1 lowered, at `aim`
  lance: number
  aim: number
  lift: number
}

/** A height, or one between two, as how far up a rider it is */
export function heightY(at: number): number {
  'worklet'
  const from = Math.min(1, Math.floor(at))
  return AIM_Y[from] + (AIM_Y[from + 1] - AIM_Y[from]) * (at - from)
}

export function riderPose({ facing, shield, lance, aim, lift }: RiderInput): Record<RiderJoint | 'tip' | 'butt', Vec> {
  'worklet'
  const at = (x: number, y: number) => ({ x: x * facing, y: y - lift })
  const lean = 5 * lance
  const level = Math.atan2(HAND.y - heightY(aim), LANCE_LENGTH)
  const angle = CARRIED + (level - CARRIED) * lance
  const along = (d: number) => at(HAND.x + Math.cos(angle) * d, HAND.y - Math.sin(angle) * d)
  return {
    head: at(5 + lean * 1.4, -131),
    shoulder: at(2 + lean, -114),
    hip: at(-3, -82),
    lanceElbow: at(-4 + lean, -96),
    lanceHand: at(HAND.x, HAND.y),
    shieldHand: at(26, heightY(shield) + 1),
    knee: at(15, -66),
    foot: at(8, -44),
    backKnee: at(12, -68),
    backFoot: at(4, -47),
    tip: along(LANCE_LENGTH),
    butt: along(-22)
  }
}

export interface HorseInput {
  facing: 1 | -1
  // How far it's come, which its legs keep up with
  gone: number
  // 0 standing to 1 at full stretch
  run: number
}

const STRIDE = 150
// Each leg's hip, and where in the stride it falls: a gallop's back pair, then its front
const LEGS = [
  { x: -30, beat: 0 },
  { x: -34, beat: 0.12 },
  { x: 26, beat: 0.46 },
  { x: 31, beat: 0.6 }
]

/** The horse's legs (hip, knee and hoof of each), trunk, neck, head and tail, and how far a stride lifts them all */
export function horsePose({ facing, gone, run }: HorseInput) {
  'worklet'
  const turn = (gone / STRIDE) * Math.PI * 2
  const lift = run * 3.5 * (1 + Math.sin(turn * 2))
  const at = (x: number, y: number) => ({ x: x * facing, y: y - lift })
  const legs = LEGS.map(({ x, beat }) => {
    const swing = turn + beat * Math.PI * 2
    const reach = Math.cos(swing) * 27 * run
    const tuck = Math.max(0, -Math.sin(swing)) * 21 * run
    const front = x > 0
    return { hip: at(x, -50), knee: at(x + reach * 0.55 + (front ? 4 : -4), -27 - tuck * 0.55), hoof: { x: (x + reach) * facing, y: -2 - tuck } }
  })
  const nod = Math.sin(turn * 2 + 0.8) * 2.5 * run
  return {
    lift,
    legs,
    rump: at(-28, -59),
    chest: at(27, -60),
    withers: at(24, -66),
    poll: at(50, -95 + nod),
    nose: at(68, -83 + nod),
    ear: at(48, -106 + nod),
    tail: at(-43, -64),
    tailTip: { x: (-52 - 18 * run) * facing, y: -34 - 20 * run + Math.sin(turn * 2) * 5 * run - lift }
  }
}

/** Lines through the rider's joints, to be stroked at LIMB_WIDTH */
export function riderLines(p: Record<RiderJoint, Vec>): Vec[][] {
  'worklet'
  return [
    [p.head, p.shoulder, p.hip],
    [p.shoulder, p.lanceElbow, p.lanceHand],
    [p.shoulder, p.shieldHand],
    [p.hip, p.backKnee, p.backFoot],
    [p.hip, p.knee, p.foot]
  ]
}

// How thick the horse's lines are: its legs, ears and tail, its neck and head, its trunk
export const HORSE_WIDTHS = [6.5, 12, 27] as const

/** The horse as lines, a set for each of HORSE_WIDTHS, and the cloth over its back */
export function horseLines(h: ReturnType<typeof horsePose>, facing: 1 | -1): { strokes: Vec[][][]; cloth: Vec[] } {
  'worklet'
  const at = (x: number, y: number) => ({ x: x * facing, y: y - h.lift })
  return {
    strokes: [[...h.legs.map(({ hip, knee, hoof }) => [hip, knee, hoof]), [h.poll, h.ear], [h.tail, h.tailTip]], [[h.withers, h.poll, h.nose]], [[h.rump, h.chest]]],
    cloth: [at(-22, -73), at(15, -73), at(20, -40), at(-27, -40)]
  }
}
