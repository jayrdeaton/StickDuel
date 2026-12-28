import type { GameIconProps } from '@tastic/shell'
import Svg, { ClipPath, Defs, G, Rect } from 'react-native-svg'

import { sceneryFor } from '../../shared/scenery'
import { Stickman } from './Stickman'

/** Player 1 at full draw */
export function GameIcon({ size, p1Color, dark }: GameIconProps) {
  const { sky, ground, shaft } = sceneryFor(dark)
  return (
    <Svg width={size} height={size} viewBox='0 0 120 120'>
      <Defs>
        <ClipPath id='archeryIcon'>
          <Rect width={120} height={120} rx={26} />
        </ClipPath>
      </Defs>
      <G clipPath='url(#archeryIcon)'>
        <Rect width={120} height={120} fill={sky[1]} />
        <Rect y={104} width={120} height={16} fill={ground} />
        <Stickman x={50} y={104} facing={1} color={p1Color} wood={shaft} angle={0.4} draw={0.9} />
      </G>
    </Svg>
  )
}
