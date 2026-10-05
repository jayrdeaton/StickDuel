const makeGesture = () => {
  const g: any = {}
  g.onBegin = () => g
  g.onUpdate = () => g
  g.onEnd = () => g
  g.onStart = () => g
  g.onChange = () => g
  g.onFinalize = () => g
  g.runOnJS = () => g
  g.minDistance = () => g
  return g
}

module.exports = {
  PanGestureHandler: ({ children }: any) => children,
  State: { ACTIVE: 'ACTIVE', END: 'END' },
  Gesture: {
    Pan: () => makeGesture(),
    Tap: () => makeGesture(),
    Simultaneous: (..._gs: any[]) => makeGesture(),
    Race: (..._gs: any[]) => makeGesture(),
    Sequence: (..._gs: any[]) => makeGesture()
  },
  GestureDetector: ({ children }: any) => children,
  GestureHandlerRootView: ({ children }: any) => children
}
