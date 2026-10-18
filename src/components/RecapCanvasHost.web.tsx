import { loadSkiaWeb } from '@tastic/hud/skia'
import { lazy, Suspense } from 'react'

import { RecapCanvasProps } from './RecapCanvas'

// Skia's web target renders through CanvasKit, a WASM build of Skia - and RecapCanvas.tsx's own
// `Skia` import binds to `global.CanvasKit` once, synchronously, at MODULE-EVALUATION time (see
// @shopify/react-native-skia's Skia.web.ts: `export const Skia = JsiSkApi(global.CanvasKit)`) - not
// lazily, and not reactively. A plain `import RecapCanvas from './RecapCanvas'` here would already
// have evaluated that binding (against a not-yet-loaded, undefined CanvasKit) before ANY component
// in the app renders at all, since Metro evaluates the whole static import graph up front. A dynamic
// import is the one thing that actually defers module evaluation to runtime, so this only imports
// RecapCanvas.tsx (and therefore @shopify/react-native-skia) AFTER loadSkiaWeb() has resolved and
// set global.CanvasKit for real.
const LazyRecapCanvas = lazy(() => loadSkiaWeb().then(() => import('./RecapCanvas')))

export default function RecapCanvasHost(props: RecapCanvasProps) {
  return (
    <Suspense fallback={null}>
      <LazyRecapCanvas {...props} />
    </Suspense>
  )
}
