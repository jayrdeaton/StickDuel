import type { Archer, Vec, Zone } from './types'

// One skeleton for the drawing and the rules: what the arrow is tested against (`limbs`) is what the board draws. The joints
// are offsets from the archer's feet. Worklets, since the board bends the bow on the UI thread as the finger moves.
export const JOINTS = ['head', 'shoulder', 'hip', 'bowElbow', 'bowHand', 'drawElbow', 'drawHand', 'frontKnee', 'frontFoot', 'backKnee', 'backFoot'] as const
export type Joint = (typeof JOINTS)[number]
export type Pose = Record<Joint, Vec>

export const HEAD_RADIUS = 11
export const LIMB_WIDTH = 7
export const ARM_REACH = 28
// How far behind the bow hand the string's hand comes at full draw
const DRAW_LENGTH = 34
// The bow's held up at guard between shots. Lowered, the arm covered the chest from nearly every arrow (a torso hit was 1 in 50)
export const REST_ANGLE = 0.35

export interface PoseInput {
  facing: 1 | -1
  // 0 standing to 1 ducking
  duck: number
  angle: number
  draw: number
  // 0 to 1, bent back by a hit
  flinch?: number
}

export function poseOf({ facing, duck, angle, draw, flinch = 0 }: PoseInput): Pose {
  'worklet'
  const hipY = -42 + 20 * duck
  const lean = 5 * duck - 9 * flinch
  const shoulderY = hipY - 32 + 5 * duck
  const shoulder = { x: facing * lean, y: shoulderY }
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const along = (d: number, drop = 0) => ({ x: shoulder.x + facing * (cos * d - sin * drop), y: shoulder.y - sin * d + drop * cos })
  const drawAt = ARM_REACH - 6 - DRAW_LENGTH * draw
  return {
    head: { x: facing * (lean * 1.5 + 1), y: shoulderY - 16 },
    shoulder,
    hip: { x: facing * -3 * duck, y: hipY },
    bowElbow: along(ARM_REACH / 2),
    bowHand: along(ARM_REACH),
    drawElbow: along(drawAt * 0.5 - 9 * draw, 9 - 6 * draw),
    drawHand: along(drawAt),
    frontKnee: { x: facing * (8 + 9 * duck), y: hipY / 2 - 1 },
    frontFoot: { x: facing * (12 + 2 * duck), y: 0 },
    backKnee: { x: facing * (-5 - 4 * duck), y: hipY / 2 + 1 },
    backFoot: { x: facing * (-12 - 6 * duck), y: 0 }
  }
}

export const restPose = (archer: Pick<Archer, 'facing' | 'ducking'>): Pose => poseOf({ facing: archer.facing, duck: archer.ducking ? 1 : 0, angle: REST_ANGLE, draw: 0 })

export interface Limb {
  zone: Zone
  from: Vec
  to: Vec
  radius: number
}

/** What an arrow can hit, nearest to fatal first: each bone as thick as it's drawn, and the head */
export function limbs(pose: Pose): Limb[] {
  const bone = (zone: Zone, from: Joint, to: Joint): Limb => ({ zone, from: pose[from], to: pose[to], radius: LIMB_WIDTH / 2 })
  return [{ zone: 'head', from: pose.head, to: pose.head, radius: HEAD_RADIUS }, bone('torso', 'shoulder', 'hip'), bone('arm', 'shoulder', 'bowElbow'), bone('arm', 'bowElbow', 'bowHand'), bone('leg', 'hip', 'frontKnee'), bone('leg', 'frontKnee', 'frontFoot'), bone('leg', 'hip', 'backKnee'), bone('leg', 'backKnee', 'backFoot')]
}
