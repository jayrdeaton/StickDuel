import { StyleSheet, View } from 'react-native'
import Svg, { Circle, Line, Path } from 'react-native-svg'

export interface StickFigureProps {
  facing: 'left' | 'right'
  isDucking: boolean
  isPinned: boolean
  isAlive: boolean
  legHitCount: number
  armHit: boolean
  color: string
  size: number // rendered height, px
}

const VIEW_HEIGHT = 100
const VIEW_WIDTH = 40
const STROKE = 4

export default function StickFigure({ facing, isDucking, isPinned, isAlive, legHitCount, armHit, color, size }: StickFigureProps) {
  const cx = VIEW_WIDTH / 2
  const dir = facing === 'right' ? 1 : -1
  const limp = legHitCount > 0

  const headR = 9
  const duck = isDucking ? 14 : 0
  const headY = 12 + duck
  const shoulderY = headY + headR + 2
  const hipY = isDucking ? 58 : 62
  const footY = 92

  // Bow arm extends toward facing direction; the off arm trails behind, drooped if arm-hit.
  const bowHandX = cx + dir * (armHit ? 10 : 16)
  const bowHandY = shoulderY + (armHit ? 8 : 2)
  const offHandX = cx - dir * (armHit ? 4 : 8)
  const offHandY = shoulderY + (armHit ? 14 : 10)

  // A limp bends the trailing leg outward and shortens its stride.
  const leadFootX = cx + dir * (limp ? 6 : 10)
  const trailFootX = cx - dir * (limp ? 10 : 10)
  const leadFootY = limp ? footY - 4 : footY
  const trailKneeX = cx - dir * (limp ? 14 : 6)
  const trailKneeY = (hipY + footY) / 2 + (limp ? 4 : 0)

  const opacity = isAlive ? 1 : 0.35

  return (
    <View style={[styles.container, { width: size * (VIEW_WIDTH / VIEW_HEIGHT), height: size }]}>
      <Svg viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} width='100%' height='100%' style={!isAlive ? styles.fallen : undefined}>
        <Circle cx={cx} cy={headY} r={headR} stroke={color} strokeWidth={STROKE} fill='none' opacity={opacity} />
        <Line x1={cx} y1={shoulderY} x2={cx} y2={hipY} stroke={color} strokeWidth={STROKE} strokeLinecap='round' opacity={opacity} />
        {/* bow arm */}
        <Line x1={cx} y1={shoulderY + 6} x2={bowHandX} y2={bowHandY} stroke={color} strokeWidth={STROKE} strokeLinecap='round' opacity={opacity} />
        {/* off arm (drawing hand) */}
        <Line x1={cx} y1={shoulderY + 6} x2={offHandX} y2={offHandY} stroke={color} strokeWidth={STROKE} strokeLinecap='round' opacity={opacity} />
        {/* lead leg */}
        <Line x1={cx} y1={hipY} x2={leadFootX} y2={leadFootY} stroke={color} strokeWidth={STROKE} strokeLinecap='round' opacity={opacity} />
        {/* trailing leg, bent at the knee when limping */}
        <Path d={`M${cx},${hipY} L${trailKneeX},${trailKneeY} L${trailFootX},${footY}`} stroke={color} strokeWidth={STROKE} strokeLinecap='round' strokeLinejoin='round' fill='none' opacity={opacity} />
        {isPinned && <Line x1={cx - 8} y1={footY} x2={cx + 8} y2={footY} stroke={color} strokeWidth={2} strokeDasharray='2,3' opacity={opacity} />}
      </Svg>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'flex-end' },
  fallen: { transform: [{ rotate: '90deg' }] }
})
