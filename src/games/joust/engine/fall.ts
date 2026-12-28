import type { Seat } from '@tastic/shell'

import { tumble } from '../../shared/ragdoll'
import { REACH } from './constants'
import { facingOf } from './pass'
import { HEAD_RADIUS, RIDER_JOINTS, type RiderJoint, riderPose } from './pose'
import type { Height } from './types'

const BONES: [RiderJoint, RiderJoint][] = [
  ['head', 'shoulder'],
  ['shoulder', 'hip'],
  ['head', 'hip'],
  ['shoulder', 'lanceElbow'],
  ['lanceElbow', 'lanceHand'],
  ['shoulder', 'shieldHand'],
  ['hip', 'knee'],
  ['knee', 'foot'],
  ['hip', 'backKnee'],
  ['backKnee', 'backFoot']
]
// What a hit at each height takes with it
const STRUCK: Record<Height, RiderJoint> = { high: 'head', middle: 'shoulder', low: 'hip' }

/** A rider knocked backward out of the saddle, every joint's x and y in RIDER_JOINTS' order for each frame */
export function unhorse(seat: Seat, height: Height, sharp: boolean): number[][] {
  const facing = facingOf(seat)
  const pose = riderPose({ facing, shield: 1, lance: 0.6, aim: 1, lift: 0 })
  const hard = sharp ? 1.3 : 1
  return tumble(
    {
      points: RIDER_JOINTS.map((joint) => ({ x: pose[joint].x - facing * REACH, y: pose[joint].y })),
      bones: BONES.map(([a, b]) => [RIDER_JOINTS.indexOf(a), RIDER_JOINTS.indexOf(b)] as const),
      push: RIDER_JOINTS.map((joint) => {
        const share = joint === STRUCK[height] ? 1.7 : joint.toLowerCase().endsWith('foot') ? 0.3 : 0.8
        return { x: -facing * 2.3 * hard * share, y: -2.4 * hard * share }
      }),
      radius: RIDER_JOINTS.map((joint) => (joint === 'head' ? HEAD_RADIUS : 3))
    },
    () => 0
  )
}
