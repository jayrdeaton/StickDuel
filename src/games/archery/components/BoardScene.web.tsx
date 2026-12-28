// On the web the canvas may only be loaded once CanvasKit has (@tastic/hud/skia's lazySkia has why).
import { lazySkia } from '@tastic/hud/skia'

import type { BoardProps } from './Board'

export const BoardScene = lazySkia<BoardProps>(() => import('./Board').then((m) => ({ default: m.Board })))
