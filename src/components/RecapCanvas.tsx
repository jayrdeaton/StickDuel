import { Canvas, Line as SkiaLine, Path, Rect } from '@shopify/react-native-skia'
import { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'

import { MatchConfig, PlayerId, PlayerState, ShotRecord, Vector2 } from '@/types'

import StickFigure from './StickFigure'

const SKY_MARGIN = 120
const FIGURE_HEIGHT_RATIO = 0.55

export interface RecapCanvasProps {
  width: number
  height: number
  config: MatchConfig
  shotLog: ShotRecord[]
  players: Record<PlayerId, PlayerState>
}

function pathToSkiaPath(points: Vector2[], scale: number, offsetX: number): string {
  if (points.length === 0) return ''
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${(offsetX + p.x * scale).toFixed(2)},${(p.y * scale).toFixed(2)}`).join(' ')
}

export default function RecapCanvas({ width, height, config, shotLog, players }: RecapCanvasProps) {
  const scale = useMemo(() => Math.min(width / config.arenaWidth, height / (config.groundY + SKY_MARGIN)), [width, height, config.arenaWidth, config.groundY])
  const offsetX = useMemo(() => (width - config.arenaWidth * scale) / 2, [width, config.arenaWidth, scale])
  const groundScreenY = config.groundY * scale
  const figureSize = groundScreenY * FIGURE_HEIGHT_RATIO

  return (
    <View style={[styles.container, { width, height }]}>
      <Canvas style={{ width, height }}>
        <Rect x={0} y={0} width={width} height={groundScreenY} color='#1a2332' />
        <Rect x={0} y={groundScreenY} width={width} height={height - groundScreenY} color='#3d2b1f' />
        <SkiaLine p1={{ x: 0, y: groundScreenY }} p2={{ x: width, y: groundScreenY }} color='rgba(255,255,255,0.15)' strokeWidth={2} />

        {shotLog.map((shot, i) => (
          <Path key={i} path={pathToSkiaPath(shot.path, scale, offsetX)} style='stroke' strokeWidth={shot.outcome === 'miss' ? 1.5 : 2.5} color={shot.outcome === 'miss' ? players[shot.playerId].color + '55' : players[shot.playerId].color} />
        ))}
      </Canvas>

      {(['p1', 'p2'] as const).map((id) => {
        const p = players[id]
        return (
          <View key={id} style={[styles.figure, { left: offsetX + p.x * scale - figureSize / 2, top: groundScreenY - figureSize }]}>
            <StickFigure facing={p.facing} isDucking={false} isPinned={p.isPinned} isAlive={p.alive} legHitCount={p.legHitCount} armHit={p.armHit} color={p.color} size={figureSize} />
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { position: 'relative' },
  figure: { position: 'absolute' }
})
