import { Circle as SvgCircle, G, Path as SvgPath } from 'react-native-svg'

import { HEAD_RADIUS, HORSE_WIDTHS, horseLines, horsePose, LIMB_WIDTH, riderLines, riderPose, SHIELD_EDGE, SHIELD_FACE } from '../engine/pose'
import type { Vec } from '../engine/types'

interface KnightProps {
  x: number
  y: number
  facing: 1 | -1
  color: string
  horse: string
  ink: string
  // 0 high, 1 middle, 2 low
  shield?: number
  aim?: number
  lance?: number
  run?: number
  gone?: number
  size?: number
}

const at = ({ x, y }: Vec) => `${x.toFixed(1)},${y.toFixed(1)}`
const along = (lines: Vec[][]) => lines.map((line) => `M${line.map(at).join(' L')}`).join(' ')

/** The board's horse and rider in SVG, from the same skeletons, for Home and How to Play, which don't load Skia on the web */
export function Knight({ x, y, facing, color, horse, ink, shield = 1, aim = 1, lance = 0, run = 0, gone = 40, size = 1 }: KnightProps) {
  const h = horsePose({ facing, gone, run })
  const p = riderPose({ facing, shield, lance, aim, lift: h.lift })
  const { strokes, cloth } = horseLines(h, facing)
  const guard = `M${at({ x: p.shieldHand.x - 2 * facing, y: p.shieldHand.y - 14 })} Q${at({ x: p.shieldHand.x + 7 * facing, y: p.shieldHand.y })} ${at({ x: p.shieldHand.x - 2 * facing, y: p.shieldHand.y + 14 })}`
  return (
    <G x={x} y={y} scale={size} fill='none' strokeLinecap='round' strokeLinejoin='round'>
      {strokes.map((lines, i) => (
        <SvgPath key={i} d={along(lines)} stroke={horse} strokeWidth={HORSE_WIDTHS[i]} />
      ))}
      <SvgPath d={`${along([cloth])} Z`} fill={color} />
      <SvgPath d={along([[p.butt, p.tip]])} stroke={ink} strokeWidth={4.5} />
      <SvgPath d={along(riderLines(p))} stroke={color} strokeWidth={LIMB_WIDTH} />
      <SvgCircle cx={p.head.x} cy={p.head.y} r={HEAD_RADIUS} fill={color} />
      <SvgPath d={guard} stroke={SHIELD_EDGE} strokeWidth={13} />
      <SvgPath d={guard} stroke={SHIELD_FACE} strokeWidth={8} />
    </G>
  )
}
