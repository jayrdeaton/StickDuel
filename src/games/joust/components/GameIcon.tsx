import type { GameIconProps } from '@tastic/shell'
import Svg, { ClipPath, Defs, G, Rect } from 'react-native-svg'

import { sceneryFor } from '../../shared/scenery'
import { Knight } from './Knight'

/** Player 1 at the gallop, lance down */
export function GameIcon({ size, p1Color, dark }: GameIconProps) {
  const { sky, ground, shaft, ink } = sceneryFor(dark)
  return (
    <Svg width={size} height={size} viewBox='0 0 120 120'>
      <Defs>
        <ClipPath id='joustIcon'>
          <Rect width={120} height={120} rx={26} />
        </ClipPath>
      </Defs>
      <G clipPath='url(#joustIcon)'>
        <Rect width={120} height={120} fill={sky[1]} />
        <Rect y={104} width={120} height={16} fill={ground} />
        <Knight x={46} y={104} facing={1} color={p1Color} horse={shaft} ink={ink} aim={0} shield={1.4} lance={0.92} run={1} gone={12} size={0.66} />
      </G>
    </Svg>
  )
}
