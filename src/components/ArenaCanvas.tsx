import { Canvas, Circle, DashPathEffect, Line as SkiaLine, Path, Rect } from '@shopify/react-native-skia'
import { useCallback, useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'

import { getBowOriginY } from '@/engine/hitZones'
import { computeLaunch, sampleTrajectory } from '@/engine/trajectory'
import { MatchConfig, PlayerState, TrajectoryGhost, Vector2 } from '@/types'

import StickFigure from './StickFigure'

const SKY_MARGIN = 120
const PREVIEW_DT_MS = 20
const PREVIEW_MAX_SAMPLES = 200
const FIGURE_HEIGHT_RATIO = 0.55

export interface ArenaCanvasProps {
  width: number
  height: number
  config: MatchConfig
  shooter: PlayerState
  target: PlayerState
  ghosts: TrajectoryGhost[]
  aimingEnabled: boolean
  onRelease: (pull: Vector2) => void
}

function pathToSkiaPath(points: Vector2[], scale: number, offsetX: number): string {
  if (points.length === 0) return ''
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${(offsetX + p.x * scale).toFixed(2)},${(p.y * scale).toFixed(2)}`).join(' ')
}

export default function ArenaCanvas({ width, height, config, shooter, target, ghosts, aimingEnabled, onRelease }: ArenaCanvasProps) {
  const [livePull, setLivePull] = useState<Vector2 | null>(null)

  const scale = useMemo(() => Math.min(width / config.arenaWidth, height / (config.groundY + SKY_MARGIN)), [width, height, config.arenaWidth, config.groundY])
  const offsetX = useMemo(() => (width - config.arenaWidth * scale) / 2, [width, config.arenaWidth, scale])

  const gameToScreenX = useCallback((x: number) => offsetX + x * scale, [offsetX, scale])
  const gameToScreenY = useCallback((y: number) => y * scale, [scale])

  const groundScreenY = gameToScreenY(config.groundY)
  const figureSize = groundScreenY * FIGURE_HEIGHT_RATIO

  const livePreviewPath = useMemo(() => {
    if (!livePull) return ''
    const launch = computeLaunch(livePull, config, shooter.armHit, shooter.isDucking)
    const origin: Vector2 = { x: shooter.x, y: getBowOriginY(shooter.isDucking, config.groundY) }
    const points = sampleTrajectory(origin, launch.velocity, config, PREVIEW_DT_MS, PREVIEW_MAX_SAMPLES)
    return pathToSkiaPath(points, scale, offsetX)
  }, [livePull, config, shooter, scale, offsetX])

  const ghostPaths = useMemo(() => ghosts.map((ghost) => pathToSkiaPath(ghost.path, scale, offsetX)), [ghosts, scale, offsetX])

  const bowOriginScreen = useMemo(() => ({ x: gameToScreenX(shooter.x), y: gameToScreenY(getBowOriginY(shooter.isDucking, config.groundY)) }), [gameToScreenX, gameToScreenY, shooter.x, shooter.isDucking, config.groundY])

  const pan = useMemo(
    () =>
      // translationX/Y are RNGH's own cumulative delta-from-gesture-start - no need to
      // track a start point ourselves (and no gesture-internal mutable state at all).
      Gesture.Pan()
        .enabled(aimingEnabled)
        .runOnJS(true)
        .onBegin(() => setLivePull({ x: 0, y: 0 }))
        .onUpdate((e) => setLivePull({ x: e.translationX / scale, y: e.translationY / scale }))
        .onEnd((e) => {
          setLivePull(null)
          onRelease({ x: e.translationX / scale, y: e.translationY / scale })
        })
        .onFinalize(() => setLivePull(null)),
    [aimingEnabled, scale, onRelease]
  )

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.container, { width, height }]}>
        <Canvas style={{ width, height }}>
          <Rect x={0} y={0} width={width} height={groundScreenY} color='#1a2332' />
          <Rect x={0} y={groundScreenY} width={width} height={height - groundScreenY} color='#3d2b1f' />
          <SkiaLine p1={{ x: 0, y: groundScreenY }} p2={{ x: width, y: groundScreenY }} color='rgba(255,255,255,0.15)' strokeWidth={2} />

          {ghostPaths.map((d, i) => d !== '' && <Path key={i} path={d} style='stroke' strokeWidth={1.5} color='rgba(255,255,255,0.25)' />)}

          {livePull && (
            // Fire-threshold dead zone: dragging inside this ring relaxes into a ghost
            // instead of firing (per the design plan's "should the threshold be visible"
            // question - visible beats invisible/felt-out for a mechanic this important).
            <Circle cx={bowOriginScreen.x} cy={bowOriginScreen.y} r={config.fireThresholdDistance * scale} style='stroke' strokeWidth={1.5} color='rgba(255,255,255,0.4)'>
              <DashPathEffect intervals={[4, 4]} />
            </Circle>
          )}

          {livePreviewPath !== '' && <Path path={livePreviewPath} style='stroke' strokeWidth={2} color='rgba(255,220,120,0.85)' />}
        </Canvas>

        <View style={[styles.figure, { left: gameToScreenX(shooter.x) - figureSize / 2, top: groundScreenY - figureSize }]}>
          <StickFigure facing={shooter.facing} isDucking={shooter.isDucking} isPinned={shooter.isPinned} isAlive={shooter.alive} legHitCount={shooter.legHitCount} armHit={shooter.armHit} color={shooter.color} size={figureSize} />
        </View>
        <View style={[styles.figure, { left: gameToScreenX(target.x) - figureSize / 2, top: groundScreenY - figureSize }]}>
          <StickFigure facing={target.facing} isDucking={target.isDucking} isPinned={target.isPinned} isAlive={target.alive} legHitCount={target.legHitCount} armHit={target.armHit} color={target.color} size={figureSize} />
        </View>
      </View>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  container: { position: 'relative' },
  figure: { position: 'absolute' }
})
