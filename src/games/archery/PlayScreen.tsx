import { useAutoPaperTheme } from '@rific/auto-paper'
import { callWorkletCallback, useKeepAwake, useWorkletCallback } from '@rific/core'
import { broadcastDeviceUnlocks } from '@tastic/achievements'
import { ConfirmDialog, useQuitConfirmation } from '@tastic/hud'
import { MatchChips, safeBack, type Seat, SettingsDialog, useActiveRound, useBackBlock, useGuideCovering, useProfiles, useUnlockToasts } from '@tastic/shell'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState, Platform, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'

import { groundLine } from './camera'
import { AimReadout } from './components/AimReadout'
import { BoardScene } from './components/BoardScene'
import { Callout } from './components/Callout'
import { MoveBar } from './components/MoveBar'
import { ResultCard } from './components/ResultCard'
import { ScoreTag } from './components/ScoreTag'
import { WindSign } from './components/WindSign'
import { aimFrom, hits, isCancel } from './engine/flight'
import type { Outcome, Vec } from './engine/types'
import { sceneryFor } from './scenery'
import { DEFAULT_SETTINGS, GUIDE_SECONDS, playerSettings } from './settings'
import { archeryStats, type MatchResult } from './stats'
import { useFeedback } from './useFeedback'
import { CPU_SEAT, type MatchRules, useMatch } from './useMatch'

const SAYS: Partial<Record<Outcome, string>> = { head: 'Headshot!', torso: 'Bullseye!', arm: 'Arm Hit!', leg: 'Leg Hit!', pin: 'Pinned!', wall: 'Off the Wall' }
// A miss this close, in world units, is worth saying so: about an archer's height
const CLOSE = 130
const EDGE = 8
// The shell's corner chips, which the scores sit between
const CHIP = 48
const DRAWN = 0
const LET_GO = 1

// A match: drag anywhere to draw the bow, let go to loose, and the turn passes when the arrow lands.
export default function PlayScreen() {
  const { mode, settings } = useActiveRound('archery', DEFAULT_SETTINGS)
  const cpu = mode !== 'twoPlayer'
  const { colors, dark } = useAutoPaperTheme()
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  // Help and level are read as they are now; the rest is the match's own
  const { guide } = playerSettings.useSettings().settings
  useKeepAwake('game')

  const [settingsOpen, setSettingsOpen] = useState(false)
  // Nothing's lost by carrying straight on when the app comes back: it's turns, so there's no Paused card
  const [away, setAway] = useState(false)
  useEffect(() => {
    const heard = AppState.addEventListener('change', (state) => setAway(state !== 'active'))
    return () => heard.remove()
  }, [])
  const covering = useGuideCovering()
  const underWay = useRef(false)
  const { confirmVisible, requestBack, cancelBack } = useQuitConfirmation(() => underWay.current, safeBack)

  const { profiles, lastSelected } = useProfiles()
  const profileOf = (seat: Seat) => (cpu && seat === CPU_SEAT ? undefined : profiles.find(({ id }) => id === lastSelected[seat]))
  const nameOf = (seat: Seat) => (cpu && seat === CPU_SEAT ? 'CPU' : (profileOf(seat)?.name ?? (cpu ? 'You' : `Player ${seat}`)))

  const feedback = useFeedback()
  const recordMatch = archeryStats.useRecordMatch()
  const showUnlocks = useUnlockToasts()
  const onMatchOver = (result: MatchResult) => {
    feedback.over(!cpu || result.winner !== CPU_SEAT)
    const people: Seat[] = cpu ? [1] : [1, 2]
    const ids: Partial<Record<Seat, string>> = {}
    const names: Partial<Record<Seat, string>> = {}
    for (const seat of people) {
      const profile = profileOf(seat)
      if (profile) [ids[seat], names[seat]] = [profile.id, profile.name]
    }
    const unlocked = recordMatch(result, ids)
    showUnlocks(broadcastDeviceUnlocks(people, unlocked.profiles, unlocked.device, ids, { winners: cpu ? undefined : [result.winner] }), people, names)
  }

  const { arena, wind, target, steps, cpuDifficulty } = settings
  const rules = useMemo<MatchRules>(() => ({ arena, wind, target, steps, cpu: cpu ? cpuDifficulty : null }), [arena, wind, target, steps, cpu, cpuDifficulty])
  const paused = settingsOpen || confirmVisible || covering || away
  const match = useMatch(rules, paused, { onLoose: feedback.loose, onLand: feedback.land, onMatchOver })
  const { duel, phase, shot, fall, scores, round, yours, cpusTurn, pull, flight, since, move, duck, fire, again } = match
  const { turn } = duel
  const shooter = duel.archers[turn]
  const landed = phase !== 'aim' && phase !== 'flight'

  // Any arrow loosed, and no winner yet
  const begun = (round > 1 || duel.turns > 0 || phase !== 'aim') && phase !== 'matchOver'
  useEffect(() => {
    underWay.current = begun
  })
  const quit = useBackBlock(begun, requestBack)

  const touch = useSharedValue<Vec | null>(null)
  const drawing = useSharedValue(false)
  // A finger still down when the turn ends or something covers the field draws nothing
  useEffect(() => {
    if (yours) return
    touch.set(null)
    drawing.set(false)
  }, [yours, touch, drawing])
  const onPull = useCallback(
    (what: number, x: number, y: number) => {
      if (what === DRAWN) feedback.draw()
      else if (yours) fire(aimFrom(x, y, shooter.facing, shooter.ducking))
    },
    [feedback, yours, fire, shooter.facing, shooter.ducking]
  )
  const pullKey = useWorkletCallback(onPull)
  const drag = useMemo(
    () =>
      Gesture.Pan()
        .enabled(yours)
        .maxPointers(1)
        .minDistance(0)
        .onBegin((e) => {
          touch.set({ x: e.x, y: e.y })
          pull.set({ x: 0, y: 0 })
        })
        .onUpdate((e) => {
          pull.set({ x: e.translationX, y: e.translationY })
          if (!drawing.get() && !isCancel(e.translationX, e.translationY)) {
            drawing.set(true)
            scheduleOnRN(callWorkletCallback, pullKey, DRAWN, 0, 0)
          }
        })
        .onFinalize((_, done) => {
          const { x, y } = pull.get()
          touch.set(null)
          drawing.set(false)
          if (done && !isCancel(x, y)) scheduleOnRN(callWorkletCallback, pullKey, LET_GO, x, y)
          else pull.set({ x: 0, y: 0 })
        }),
    [yours, touch, pull, drawing, pullKey]
  )

  // Arrow keys step and duck at a computer
  useEffect(() => {
    if (Platform.OS !== 'web' || !yours) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') move(-1)
      else if (e.key === 'ArrowRight') move(1)
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!e.repeat && shooter.ducking === (e.key === 'ArrowUp')) duck()
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [yours, move, duck, shooter.ducking])

  const scenery = sceneryFor(dark)
  const seatColors = { 1: colors.primary, 2: colors.secondary }
  const onSeatColors = { 1: colors.onPrimary, 2: colors.onSecondary }
  const line = groundLine(height)
  const title = (seat: Seat, wins: string) => (nameOf(seat) === 'You' ? `You ${wins}!` : `${nameOf(seat)} ${wins}s!`)

  let call: { words: string; seat?: Seat } | null = null
  if (phase === 'landed' && shot) {
    const { facing, x } = duel.archers[shot.seat === 1 ? 2 : 1]
    const short = (shot.end.x - x) * facing
    const missed = Math.abs(short) < CLOSE ? 'So Close!' : short > 0 ? 'Too Short' : 'Too Far'
    call = { words: SAYS[shot.outcome] ?? missed, seat: hits(shot.outcome) ? shot.seat : undefined }
  } else if (phase === 'roundOver' && duel.winner) call = { words: title(duel.winner, 'Score'), seat: duel.winner }
  // Whose turn it is, until they do something with it
  else if (phase === 'aim' && !cpu && duel.steps === steps && !shooter.ducking) call = { words: `${nameOf(turn)}'s Turn`, seat: turn }

  const tag = (seat: Seat) => <ScoreTag name={nameOf(seat)} color={seatColors[seat]} onColor={onSeatColors[seat]} ink={scenery.ink} score={scores[seat]} target={target} archer={duel.archers[seat]} lit={turn === seat} right={seat === 2} />
  return (
    <View style={styles.screen}>
      <GestureDetector gesture={drag}>
        <View style={StyleSheet.absoluteFill} accessible accessibilityLabel='Field' accessibilityHint='Drag back and let go to shoot'>
          <BoardScene width={width} height={height} dark={dark} duel={duel} colors={seatColors} aiming={phase === 'aim'} pull={pull} touch={touch} guide={cpusTurn ? 0 : GUIDE_SECONDS[guide]} shot={shot} landed={landed} flight={flight} since={since} fall={fall} />
        </View>
      </GestureDetector>

      <View style={[styles.top, { top: insets.top + EDGE, left: insets.left + EDGE * 2 + CHIP, right: insets.right + EDGE * 2 + CHIP }]} pointerEvents='none'>
        {tag(1)}
        <WindSign wind={duel.wind} ink={scenery.ink} />
        {tag(2)}
      </View>

      <View style={[styles.call, { top: insets.top + EDGE + CHIP + 24 }]} pointerEvents='none'>
        {call ? <Callout words={call.words} color={call.seat ? onSeatColors[call.seat] : scenery.ink} banner={call.seat && seatColors[call.seat]} /> : null}
      </View>

      {yours ? (
        <View style={[styles.call, { top: insets.top + EDGE + CHIP + 84 }]} pointerEvents='none'>
          <AimReadout key={turn} shooter={shooter} pull={pull} last={duel.last[turn]?.aim} ink={scenery.ink} />
        </View>
      ) : null}

      {steps > 0 ? (
        <View style={[styles.moves, { top: line, bottom: insets.bottom }]} pointerEvents='box-none'>
          <MoveBar duel={duel} steps={steps} color={seatColors[turn]} onColor={onSeatColors[turn]} enabled={yours} onStep={move} onDuck={duck} />
        </View>
      ) : null}

      {phase === 'matchOver' && duel.winner ? <ResultCard winner={duel.winner} title={title(duel.winner, 'Win')} scores={scores} colors={seatColors} onColors={onSeatColors} onAgain={again} onQuit={safeBack} /> : null}

      <MatchChips playing={false} faceToFace={false} onBack={requestBack} onSettings={() => setSettingsOpen(true)} />
      <SettingsDialog visible={settingsOpen} onDismiss={() => setSettingsOpen(false)} />
      <ConfirmDialog visible={confirmVisible} title='Quit Match?' message='This match will be lost.' confirmLabel='Quit' cancelLabel='Keep Playing' icon='alert-circle-outline' destructive={false} onConfirm={quit} onCancel={cancelBack} />
    </View>
  )
}

const styles = StyleSheet.create({
  call: { alignItems: 'center', left: 16, position: 'absolute', right: 16 },
  moves: { alignItems: 'center', justifyContent: 'center', left: 0, position: 'absolute', right: 0 },
  screen: { flex: 1, overflow: 'hidden' },
  top: { alignItems: 'flex-start', flexDirection: 'row', justifyContent: 'space-between', position: 'absolute' }
})
