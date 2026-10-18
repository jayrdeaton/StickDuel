import ArenaCanvas, { ArenaCanvasProps } from './ArenaCanvas'

// Trivial passthrough on native - Skia's native bindings are ready via JSI before any JS even runs,
// so there's nothing to defer. See ArenaCanvasHost.web.tsx for why web needs an actual wrapper here:
// it's not a symmetry-for-its-own-sake thing, native genuinely doesn't need this.
export default function ArenaCanvasHost(props: ArenaCanvasProps) {
  return <ArenaCanvas {...props} />
}
