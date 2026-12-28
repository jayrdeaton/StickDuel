import { groundY } from './arena'
import { HEAD_RADIUS, type Joint, JOINTS, type Pose } from './pose'
import type { Arena, Vec } from './types'

// An archer going down, worked out once as they're hit and then only played back: each frame is every joint's x and y in
// JOINTS' order, in the world. Points held together by bones (Verlet), knocked by the arrow and stopped by the ground.
export const FALL_FPS = 60
const FRAMES = 110
const PASSES = 10
const PULL = 1500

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

export function fallFrames(pose: Pose, feet: Vec, arena: Arena, hit: 'head' | 'torso', velocity: Vec): number[][] {
  const at = JOINTS.map((joint) => ({ x: feet.x + pose[joint].x, y: feet.y + pose[joint].y }))
  const speed = Math.max(1, Math.hypot(velocity.x, velocity.y))
  const push = { x: (velocity.x / speed) * 5.5, y: Math.min(0, (velocity.y / speed) * 2) - 1.6 }
  const before = at.map((p, i) => {
    const share = JOINTS[i] === hit || (hit === 'torso' && JOINTS[i] === 'shoulder') ? 1.6 : JOINTS[i].endsWith('Foot') ? 0 : 0.7
    return { x: p.x - push.x * share, y: p.y - push.y * share }
  })
  const bones = BONES.map(([a, b]) => {
    const from = JOINTS.indexOf(a)
    const to = JOINTS.indexOf(b)
    return { from, to, length: Math.hypot(at[to].x - at[from].x, at[to].y - at[from].y) }
  })
  const frames: number[][] = [at.flatMap((p) => [p.x, p.y])]
  for (let frame = 1; frame < FRAMES; frame++) {
    at.forEach((p, i) => {
      const vx = (p.x - before[i].x) * 0.985
      const vy = (p.y - before[i].y) * 0.985
      before[i] = { x: p.x, y: p.y }
      p.x += vx
      p.y += vy + PULL / FALL_FPS ** 2
    })
    for (let pass = 0; pass < PASSES; pass++) {
      for (const { from, to, length } of bones) {
        const a = at[from]
        const b = at[to]
        const apart = Math.hypot(b.x - a.x, b.y - a.y) || 0.001
        const k = (apart - length) / apart / 2
        const dx = (b.x - a.x) * k
        const dy = (b.y - a.y) * k
        a.x += dx
        a.y += dy
        b.x -= dx
        b.y -= dy
      }
      at.forEach((p, i) => {
        const floor = groundY(arena, p.x) - (JOINTS[i] === 'head' ? HEAD_RADIUS : 2)
        if (p.y <= floor) return
        p.y = floor
        // Drags along the ground rather than sliding
        before[i].x += (p.x - before[i].x) * 0.35
      })
    }
    frames.push(at.flatMap((p) => [p.x, p.y]))
  }
  return frames
}
