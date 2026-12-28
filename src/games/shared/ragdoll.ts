// A body going down, worked out once as it's hit and then only played back: each frame is every point's x and y in order, in
// the world. Points held together by bones (Verlet), stopped by the ground.
export const FALL_FPS = 60
const FRAMES = 110
const PASSES = 10
const PULL = 1500

export interface Point {
  x: number
  y: number
}

export interface Body {
  points: Point[]
  // Pairs of points, by index
  bones: readonly (readonly [number, number])[]
  // How each point sets off, per frame
  push: Point[]
  // How far each keeps off the ground
  radius: readonly number[]
}

export function tumble({ points, bones, push, radius }: Body, groundY: (x: number) => number): number[][] {
  const at = points.map((p) => ({ ...p }))
  const before = at.map((p, i) => ({ x: p.x - push[i].x, y: p.y - push[i].y }))
  const lengths = bones.map(([a, b]) => Math.hypot(at[b].x - at[a].x, at[b].y - at[a].y))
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
      bones.forEach(([from, to], i) => {
        const a = at[from]
        const b = at[to]
        const apart = Math.hypot(b.x - a.x, b.y - a.y) || 0.001
        const k = (apart - lengths[i]) / apart / 2
        const dx = (b.x - a.x) * k
        const dy = (b.y - a.y) * k
        a.x += dx
        a.y += dy
        b.x -= dx
        b.y -= dy
      })
      at.forEach((p, i) => {
        const floor = groundY(p.x) - radius[i]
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
