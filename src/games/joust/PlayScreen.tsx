import { safeBack, type Seat, useActiveRound, useAtComputer } from '@tastic/shell'
import { useEffect, useMemo } from 'react'
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Text } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Callout } from '../shared/Callout'
import { ResultCard } from '../shared/ResultCard'
import { ScoreTag } from '../shared/ScoreTag'
import { CPU_SEAT, otherSeat } from '../shared/seats'
import { CHIP, DuelChrome, EDGE, useDuelScreen } from '../shared/useDuelScreen'
import { BoardScene } from './components/BoardScene'
import { ControlPad, PAD_HEIGHT, type Part } from './components/ControlPad'
import { HEIGHTS, PACES, STRENGTH } from './engine/constants'
import type { Clash } from './engine/types'
import { DEFAULT_SETTINGS } from './settings'
import { joustStats, type MatchResult } from './stats'
import { useFeedback } from './useFeedback'
import { type MatchRules, useMatch } from './useMatch'

// High, middle and low for each hand, by where the keys are rather than what's printed on them
const KEYS: Record<Seat, Record<Part, string>> = { 1: { shield: 'QAZ', lance: 'WSX' }, 2: { shield: 'PLM', lance: 'OKN' } }
// Between one stride's hoofbeats and the next
const STRIDE_MS = 360

/** Why a pass went the way it did, where the picture alone doesn't say. `whose` is "Your" or "Ann's". */
function reason({ blows, winner }: Clash, whose: (seat: Seat) => string): string | null {
  if (!winner) return null
  const loser = otherSeat(winner)
  const [won, lost] = [blows[winner], blows[loser]]
  if (lost.verdict === 'late') return `${whose(loser)} Lance Was Too Late`
  if (lost.verdict === 'blocked') return `${whose(loser)} Lance Was Blocked`
  if (lost.verdict !== 'hit' || !won.height || !lost.height) return null
  return STRENGTH[won.height] > STRENGTH[lost.height] ? 'Higher Strike Wins' : 'Last Second Strike Wins'
}

function words({ blows, winner, down }: Clash): string {
  if (winner) return 'Unhorsed!'
  if (down.length > 0) return 'Both Down!'
  const verdicts = [blows[1].verdict, blows[2].verdict]
  return verdicts.includes('blocked') ? 'Blocked!' : verdicts.includes('late') ? 'Too Late!' : 'No Strike!'
}

// A match: both riders at once, each with a shield to move and a lance to lower once a pass.
export default function PlayScreen() {
  const { mode, settings } = useActiveRound('joust', DEFAULT_SETTINGS)
  const cpu = mode !== 'twoPlayer'
  const { paused, scenery, dark, seatColors, onSeatColors, nameOf, title, record, chrome } = useDuelScreen(cpu)
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const atComputer = useAtComputer()

  const feedback = useFeedback()
  const recordMatch = joustStats.useRecordMatch()
  const isYours = (seat: Seat) => !cpu || seat !== CPU_SEAT
  const { pace, target, cpuDifficulty } = settings
  const rules = useMemo<MatchRules>(() => ({ pace, target, cpu: cpu ? cpuDifficulty : null }), [pace, target, cpu, cpuDifficulty])
  const { phase, pass, riders, result, falls, scores, clock, shield, lance, again } = useMatch(rules, paused, {
    onCharge: feedback.charge,
    onShield: (seat) => feedback.shield(isYours(seat)),
    onLance: (seat) => feedback.lance(isYours(seat)),
    onMeet: feedback.meet,
    onMatchOver: (match: MatchResult) => {
      feedback.over(isYours(match.winner))
      record(match.winner, (ids) => recordMatch(match, ids))
    }
  })
  const charging = phase === 'charge'
  const begun = (pass > 1 || phase !== 'ready') && phase !== 'matchOver'

  const { stride } = feedback
  useEffect(() => {
    if (!charging || paused) return
    const { seconds } = PACES[pace]
    const timer = setInterval(() => stride(Math.min(1, clock.get() / seconds)), STRIDE_MS)
    return () => clearInterval(timer)
  }, [charging, paused, pace, clock, stride])

  useEffect(() => {
    if (Platform.OS !== 'web' || paused || (phase !== 'ready' && phase !== 'charge')) return
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      for (const seat of cpu ? ([1] as const) : ([1, 2] as const))
        for (const part of ['shield', 'lance'] as const) {
          const i = KEYS[seat][part].indexOf(e.code.replace('Key', ''))
          if (i < 0) continue
          e.preventDefault()
          if (part === 'shield') shield(seat, HEIGHTS[i])
          else lance(seat, HEIGHTS[i])
        }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, paused, cpu, shield, lance])

  const padBottom = insets.bottom + 10
  const ground = height - padBottom - PAD_HEIGHT - 26
  const leader: Seat = scores[1] > scores[2] ? 1 : 2
  const why = result && phase === 'met' ? reason(result, (seat) => (nameOf(seat) === 'You' ? 'Your' : `${nameOf(seat)}'s`)) : null
  const call = phase === 'ready' ? { words: `Pass ${pass}` } : result && phase === 'met' ? { words: words(result), seat: result.winner ?? undefined } : null

  const tag = (seat: Seat) => <ScoreTag name={nameOf(seat)} color={seatColors[seat]} onColor={onSeatColors[seat]} ink={scenery.ink} score={scores[seat]} target={target} lit right={seat === 2} />
  const pad = (seat: Seat) => (
    <ControlPad
      rider={riders[seat]}
      name={nameOf(seat)}
      color={seatColors[seat]}
      onColor={onSeatColors[seat]}
      charging={charging}
      mirrored={seat === 2}
      letters={atComputer ? KEYS[seat] : null}
      onShield={(to) => {
        if (!paused && (charging || phase === 'ready')) shield(seat, to)
      }}
      onLance={(to) => {
        if (!paused) lance(seat, to)
      }}
    />
  )
  return (
    <View style={styles.screen}>
      <View style={StyleSheet.absoluteFill} pointerEvents='none'>
        <BoardScene width={width} height={height} ground={ground} dark={dark} pace={pace} riders={riders} colors={seatColors} clock={clock} result={result} falls={falls} />
      </View>

      <View style={[styles.top, { top: insets.top + EDGE, left: insets.left + EDGE * 2 + CHIP, right: insets.right + EDGE * 2 + CHIP }]} pointerEvents='none'>
        {tag(1)}
        {tag(2)}
      </View>

      <View style={[styles.call, { top: insets.top + EDGE + CHIP + 24 }]} pointerEvents='none'>
        {call ? <Callout words={call.words} color={call.seat ? onSeatColors[call.seat] : scenery.ink} banner={call.seat && seatColors[call.seat]} /> : null}
        {why ? (
          <Text variant='titleMedium' style={{ color: scenery.ink }}>
            {why}
          </Text>
        ) : null}
      </View>

      <View style={[styles.pads, cpu && styles.alone, { bottom: padBottom, left: insets.left + 12, right: insets.right + 12 }]} pointerEvents='box-none'>
        {pad(1)}
        {cpu ? null : pad(2)}
      </View>

      {phase === 'matchOver' ? <ResultCard winner={leader} title={title(leader, 'Win')} scores={scores} colors={seatColors} onColors={onSeatColors} onAgain={again} onQuit={safeBack} /> : null}

      <DuelChrome chrome={chrome} begun={begun} playing={charging} />
    </View>
  )
}

const styles = StyleSheet.create({
  alone: { justifyContent: 'center' },
  call: { alignItems: 'center', gap: 4, left: 16, position: 'absolute', right: 16 },
  pads: { flexDirection: 'row', gap: 20, justifyContent: 'space-between', position: 'absolute' },
  screen: { flex: 1, overflow: 'hidden' },
  top: { alignItems: 'flex-start', flexDirection: 'row', justifyContent: 'space-between', position: 'absolute' }
})
