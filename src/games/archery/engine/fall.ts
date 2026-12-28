import { tumble } from '../../shared/ragdoll'
import { groundY } from './arena'
import { HEAD_RADIUS, type Joint, JOINTS, type Pose } from './pose'
import type { Arena, Vec } from './types'

const BONES: [Joint, Joint][] = [
  ['head', 'shoulder'],
  ['shoulder', 'hip'],
  ['head', 'hip'],
  ['shoulder', 'bowElbow'],
  ['bowElbow', 'bowHand'],
  ['shoulder', 'drawElbow'],
  ['drawElbow', 'drawHand'],
  ['hip', 'frontKnee'],
  ['frontKnee', 'frontFoot'],
  ['hip', 'backKnee'],
  ['backKnee', 'backFoot']
]

/** An archer going down, knocked by the arrow: each frame is every joint's x and y in JOINTS' order */
export function fallFrames(pose: Pose, feet: Vec, arena: Arena, hit: 'head' | 'torso', velocity: Vec): number[][] {
  const speed = Math.max(1, Math.hypot(velocity.x, velocity.y))
  const push = { x: (velocity.x / speed) * 5.5, y: Math.min(0, (velocity.y / speed) * 2) - 1.6 }
  const share = (joint: Joint) => (joint === hit || (hit === 'torso' && joint === 'shoulder') ? 1.6 : joint.endsWith('Foot') ? 0 : 0.7)
  return tumble(
    {
      points: JOINTS.map((joint) => ({ x: feet.x + pose[joint].x, y: feet.y + pose[joint].y })),
      bones: BONES.map(([a, b]) => [JOINTS.indexOf(a), JOINTS.indexOf(b)] as const),
      push: JOINTS.map((joint) => ({ x: push.x * share(joint), y: push.y * share(joint) })),
      radius: JOINTS.map((joint) => (joint === 'head' ? HEAD_RADIUS : 2))
    },
    (x) => groundY(arena, x)
  )
}
