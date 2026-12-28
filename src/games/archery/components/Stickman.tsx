import { Circle as SvgCircle, G, Path as SvgPath } from 'react-native-svg'

import { HEAD_RADIUS, LIMB_WIDTH, poseOf } from '../engine/pose'

interface StickmanProps {
  x: number
  y: number
  facing: 1 | -1
  color: string
  // The bow, its string and arrow
  wood: string
  angle?: number
  draw?: number
  duck?: number
}

/** The board's archer in SVG, from the same skeleton, for Home and How to Play, which don't load Skia on the web */
export function Stickman({ x, y, facing, color, wood, angle = 0.35, draw = 0, duck = 0 }: StickmanProps) {
  const p = poseOf({ facing, duck, angle, draw })
  const at = ({ x, y }: { x: number; y: number }) => `${x.toFixed(1)},${y.toFixed(1)}`
  const ux = facing * Math.cos(angle)
  const uy = -Math.sin(angle)
  const hand = p.bowHand
  const bend = 8 + 7 * draw
  const half = 25 - 3 * draw
  const tip = (side: 1 | -1) => ({ x: hand.x - ux * bend - uy * half * side, y: hand.y - uy * bend + ux * half * side })
  const belly = (end: { x: number; y: number }) => ({ x: (end.x + hand.x) / 2 + ux * 9, y: (end.y + hand.y) / 2 + uy * 9 })
  const [top, bottom] = [tip(1), tip(-1)]
  const head = { x: p.drawHand.x + ux * 38, y: p.drawHand.y + uy * 38 }
  return (
    <G x={x} y={y}>
      {draw > 0 ? <SvgPath d={`M${at(p.drawHand)} L${at(head)}`} stroke={wood} strokeWidth={2.6} strokeLinecap='round' fill='none' /> : null}
      <SvgPath d={`M${at(top)} ${draw > 0 ? `L${at(p.drawHand)}` : ''} L${at(bottom)}`} stroke={wood} strokeWidth={1.3} fill='none' />
      <SvgPath d={`M${at(p.head)} L${at(p.shoulder)} L${at(p.hip)} M${at(p.shoulder)} L${at(p.bowHand)} M${at(p.shoulder)} L${at(p.drawElbow)} L${at(p.drawHand)} M${at(p.frontFoot)} L${at(p.frontKnee)} L${at(p.hip)} L${at(p.backKnee)} L${at(p.backFoot)}`} stroke={color} strokeWidth={LIMB_WIDTH} strokeLinecap='round' strokeLinejoin='round' fill='none' />
      <SvgCircle cx={p.head.x} cy={p.head.y} r={HEAD_RADIUS} fill={color} />
      <SvgPath d={`M${at(top)} Q${at(belly(top))} ${at(hand)} Q${at(belly(bottom))} ${at(bottom)}`} stroke={wood} strokeWidth={4} strokeLinecap='round' fill='none' />
    </G>
  )
}
