/* global jest */
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const handleUnhandledRejection = (reason) => {
  // eslint-disable-next-line no-console
  console.error('UnhandledRejection in tests:', reason)
}

const handleUncaughtException = (err) => {
  // eslint-disable-next-line no-console
  console.error('UncaughtException in tests:', err)
}

if (typeof process !== 'undefined' && process && process.on) {
  process.on('unhandledRejection', handleUnhandledRejection)
  process.on('uncaughtException', handleUncaughtException)
}

// SkiaGate.web.tsx imports this exact subpath directly
// (`@shopify/react-native-skia/lib/module/web`) to get `WithSkiaWeb`, which
// bootstraps CanvasKit/WASM before rendering - nothing this app's current
// test suite reaches (a console.warn planted in the real, installed
// lib/module/web/index.js confirmed it never fires while running the full
// suite), but registering it now stops it from silently starting to load
// real, unmocked CanvasKit-loading code the moment a future test exercises
// game.tsx/recap.tsx's Skia-rendering path. `WithSkiaWeb` is a React
// component (lazy-loads `getComponent()` behind a Suspense boundary once
// CanvasKit is ready), so the stub is a component too, matching real usage
// (`<SkiaGate getComponent={...} componentProps={...} />` in game.tsx and
// recap.tsx) without touching CanvasKit at all.
jest.mock('@shopify/react-native-skia/lib/module/web', () => ({
  __esModule: true,
  WithSkiaWeb: () => null
}))
