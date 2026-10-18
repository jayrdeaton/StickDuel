import { useKeepAwake } from '@rific/core'
import { IconButton, useVibration } from '@rific/feedback-press'
import { useToast } from '@rific/toaster'
import { useRouter } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'

import ArenaCanvasHost from '@/components/ArenaCanvasHost'
import ArrowFlight from '@/components/ArrowFlight'
import HandoffScreen from '@/components/HandoffScreen'
import MoveControls from '@/components/MoveControls'
import SettingsDialog from '@/components/SettingsDialog'
import StatusIcons from '@/components/StatusIcons'
import StepBudgetIndicator from '@/components/StepBudgetIndicator'
import TurnBanner from '@/components/TurnBanner'
import { stepCostMultiplier } from '@/engine/archery'
import { useGameStats } from '@/hooks/useGameStats'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { advanceTurn, beginAiming, completeFlight, endHandoff, moveStep, releaseDrag, toggleDuck } from '@/redux/matchSlice'
import { OTHER_PLAYER, ShotOutcome } from '@/types'

const OUTCOME_MESSAGE: Record<ShotOutcome, { title: string; level: 'success' | 'warning' | 'error' | 'info' }> = {
  miss: { title: 'Miss', level: 'info' },
  'hit-head': { title: 'Headshot!', level: 'success' },
  'hit-torso': { title: 'Bullseye!', level: 'success' },
  'hit-arm': { title: 'Arm hit: draw power reduced', level: 'warning' },
  'hit-leg': { title: 'Leg hit: movement costs more', level: 'warning' },
  'hit-foot-pin': { title: 'Pinned! No more movement', level: 'error' }
}

export default function GameScreen() {
  const { width, height } = useWindowDimensions()
  const router = useRouter()
  const dispatch = useAppDispatch()
  const toast = useToast()
  const vibe = useVibration()
  const { recordMatch } = useGameStats()
  const [settingsOpen, setSettingsOpen] = useState(false)
  // Keeps the screen from dimming and locking while a match is up, unless Keep Awake is off in
  // Settings (read live, so the toggle applies mid-match). Expo only does this by itself in
  // development builds, and the OS auto-lock only counts screen touches, so a long think on a turn
  // could let a release build lock mid-match. The setting and the expo-keep-awake module are
  // @rific/core's, from _layout.tsx's KeepAwakeBridge.
  useKeepAwake('game')

  const phase = useAppSelector((s) => s.match.phase)
  const players = useAppSelector((s) => s.match.players)
  const turn = useAppSelector((s) => s.match.turn)
  const config = useAppSelector((s) => s.match.config)
  const pendingShot = useAppSelector((s) => s.match.pendingShot)
  const shotLog = useAppSelector((s) => s.match.shotLog)
  const winner = useAppSelector((s) => s.match.winner)

  const shooter = players[turn.activePlayer]
  const target = players[OTHER_PLAYER[turn.activePlayer]]

  useEffect(() => {
    if (phase !== 'turn-start') return
    const timer = setTimeout(() => dispatch(beginAiming()), 650)
    return () => clearTimeout(timer)
  }, [phase, dispatch, turn.turnNumber, turn.activePlayer])

  useEffect(() => {
    if (phase !== 'resolving-hit' || !pendingShot) return
    const { title, level } = OUTCOME_MESSAGE[pendingShot.outcome]
    toast[level](title)
    if (pendingShot.outcome === 'miss') vibe.selection()
    else if (pendingShot.outcome === 'hit-head' || pendingShot.outcome === 'hit-torso') vibe.forceLong()
    else vibe.notification()

    const timer = setTimeout(() => dispatch(advanceTurn()), 900)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  useEffect(() => {
    if (phase !== 'game-over') return
    recordMatch({ winner, players, shotLog, turnNumber: turn.turnNumber })
    router.replace('/recap')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  const handleRelease = useCallback((pull: { x: number; y: number }) => dispatch(releaseDrag(pull)), [dispatch])
  const handleFlightComplete = useCallback(() => dispatch(completeFlight()), [dispatch])

  const cost = stepCostMultiplier(shooter.legHitCount)

  return (
    <View style={styles.container}>
      <TurnBanner activePlayer={turn.activePlayer} turnNumber={turn.turnNumber} color={shooter.color} />
      <View style={styles.settingsBtn}>
        <IconButton icon='cog' onPress={() => setSettingsOpen(true)} accessibilityLabel='Settings' />
      </View>

      <View style={styles.hudRow}>
        <StatusIcons armHit={players.p1.armHit} isPinned={players.p1.isPinned} legHitCount={players.p1.legHitCount} />
        <StepBudgetIndicator stepsRemaining={turn.stepsRemaining} costMultiplier={cost} />
        <StatusIcons armHit={players.p2.armHit} isPinned={players.p2.isPinned} legHitCount={players.p2.legHitCount} />
      </View>

      <View style={styles.arenaContainer}>
        <ArenaCanvasHost width={width} height={height * 0.62} config={config} shooter={shooter} target={target} ghosts={turn.ghosts} aimingEnabled={phase === 'aiming'} onRelease={handleRelease} />

        {phase === 'arrow-flight' && pendingShot && <ArrowFlight path={pendingShot.path} color={players[pendingShot.playerId].color} onComplete={handleFlightComplete} />}
      </View>

      {phase === 'aiming' && (
        <View style={styles.controls}>
          <MoveControls canMoveLeft={turn.stepsRemaining >= cost} canMoveRight={turn.stepsRemaining >= cost} canToggleDuck={turn.stepsRemaining >= config.duckToggleStepCost} isDucking={shooter.isDucking} isPinned={shooter.isPinned} onMoveLeft={() => dispatch(moveStep({ direction: 'left' }))} onMoveRight={() => dispatch(moveStep({ direction: 'right' }))} onToggleDuck={() => dispatch(toggleDuck())} />
        </View>
      )}

      {phase === 'handoff' && <HandoffScreen nextPlayer={target} onReady={() => dispatch(endHandoff())} />}

      <SettingsDialog visible={settingsOpen} onDismiss={() => setSettingsOpen(false)} />
    </View>
  )
}

const styles = StyleSheet.create({
  arenaContainer: { flex: 1 },
  container: { backgroundColor: '#0f0f0f', flex: 1, paddingTop: 44 },
  controls: { paddingBottom: 24, paddingTop: 12 },
  hudRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8 },
  settingsBtn: { position: 'absolute', right: 4, top: 40 }
})
