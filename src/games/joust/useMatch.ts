import type { Seat } from '@tastic/shell'
import { useCallback, useEffect, useRef, useState } from 'react'
import { cancelAnimation, Easing, useSharedValue, withTiming } from 'react-native-reanimated'

import { CPU_SEAT, otherSeat } from '../shared/seats'
import { PACES } from './engine/constants'
import { aimLance, answerLance, type CpuPlan, planPass } from './engine/cpu'
import { unhorse } from './engine/fall'
import { clash, freshRiders, lowerLance, moveShield } from './engine/pass'
import type { Clash, CpuLevel, Height, Pace, Rider, Riders } from './engine/types'
import { countPass, type MatchResult, noPasses } from './stats'

// ready: at their ends, shields free to move. met: the lances have landed, and they ride on past.
export type Phase = 'ready' | 'charge' | 'met' | 'matchOver'

export interface MatchRules {
  pace: Pace
  target: number
  // Null between two people
  cpu: CpuLevel | null
}

interface Match {
  phase: Phase
  pass: number
  riders: Riders
  result: Clash | null
  falls: Partial<Record<Seat, number[][]>>
  scores: Record<Seat, number>
}

export interface MatchEvents {
  onCharge: () => void
  onShield: (seat: Seat) => void
  onLance: (seat: Seat) => void
  onMeet: (result: Clash) => void
  onMatchOver: (result: MatchResult) => void
}

export const READY_MS = 1500
const MET_MS = 2300
// The clock runs on past the meeting, for the riders going by and going down
export const AFTER_S = 3

const newMatch = (): Match => ({ phase: 'ready', pass: 1, riders: freshRiders(), result: null, falls: {}, scores: { 1: 0, 2: 0 } })

/** A match, one pass at a time. Both riders act while the clock runs, and the engine decides the pass as they meet. */
export function useMatch(rules: MatchRules, paused: boolean, events: MatchEvents) {
  const [match, setMatch] = useState(newMatch)
  const { phase, riders, scores } = match
  const { pace, cpu, target } = rules
  const { seconds } = PACES[pace]

  // Seconds into the charge: drawn from `clock`, and judged by the time each tap came in
  const clock = useSharedValue(0)
  const run = useRef({ before: 0, since: null as number | null })
  // As they are this instant, for taps closer together than a render
  const live = useRef(riders)
  const plan = useRef<CpuPlan | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const counts = useRef(noPasses())
  const latest = useRef(events)
  useEffect(() => {
    latest.current = events
  })

  const time = useCallback(() => run.current.before + (run.current.since === null ? 0 : (performance.now() - run.current.since) / 1000), [])
  const change = useCallback((seat: Seat, to: (rider: Rider) => Rider): boolean => {
    const after = to(live.current[seat])
    if (after === live.current[seat]) return false
    const next = { ...live.current, [seat]: after }
    live.current = next
    setMatch((before) => ({ ...before, riders: next }))
    return true
  }, [])

  const shield = useCallback(
    (seat: Seat, to: Height) => {
      if (change(seat, (rider) => moveShield(rider, to, run.current.since === null ? -1 : time()))) latest.current.onShield(seat)
    },
    [change, time]
  )
  // The CPU's shield, when its time comes
  const cpuShield = useCallback(
    (at: number, height: Height) => {
      timers.current.push(setTimeout(() => shield(CPU_SEAT, height), Math.max(0, at - time()) * 1000))
    },
    [shield, time]
  )
  const lance = useCallback(
    (seat: Seat, height: Height) => {
      if (run.current.since === null) return
      const at = time()
      if (!change(seat, (rider) => lowerLance(rider, height, at))) return
      latest.current.onLance(seat)
      if (cpu === null || seat === CPU_SEAT) return
      const answer = answerLance(cpu)
      if (answer === null) return
      // In the plan as well, in case the match is paused before it comes
      plan.current?.shields.push({ at: at + answer, height })
      cpuShield(at + answer, height)
    },
    [change, time, cpu, cpuShield]
  )

  useEffect(() => {
    if (phase !== 'ready' || paused) return
    const timer = setTimeout(() => {
      run.current = { before: 0, since: null }
      plan.current = cpu ? planPass(cpu, pace) : null
      setMatch((before) => ({ ...before, phase: 'charge' }))
      latest.current.onCharge()
    }, READY_MS)
    return () => clearTimeout(timer)
  }, [phase, paused, cpu, pace])

  useEffect(() => {
    if (phase !== 'charge' || paused) return
    const from = run.current.before
    run.current.since = performance.now()
    clock.set(from)
    clock.set(withTiming(seconds + AFTER_S, { duration: (seconds + AFTER_S - from) * 1000, easing: Easing.linear }))
    const meet = setTimeout(
      () => {
        const result = clash(live.current, pace)
        const falls: Match['falls'] = {}
        for (const seat of result.down) {
          const { height, sharp } = result.blows[otherSeat(seat)]
          falls[seat] = unhorse(seat, height ?? 'middle', sharp)
        }
        for (const seat of [1, 2] as const) counts.current[seat] = countPass(counts.current[seat], result, seat)
        setMatch((before) => ({ ...before, phase: 'met', result, falls, scores: result.winner ? { ...before.scores, [result.winner]: before.scores[result.winner] + 1 } : before.scores }))
        latest.current.onMeet(result)
      },
      (seconds - from) * 1000
    )
    if (cpu && plan.current) {
      const { lanceAt, shields } = plan.current
      if (!live.current[CPU_SEAT].lance) timers.current.push(setTimeout(() => lance(CPU_SEAT, aimLance(cpu, live.current[1].shield)), Math.max(0, lanceAt - from) * 1000))
      for (const { at, height } of shields) if (at > from) cpuShield(at, height)
    }
    return () => {
      const now = time()
      run.current = { before: now, since: null }
      clearTimeout(meet)
      timers.current.forEach(clearTimeout)
      timers.current = []
      // Held where it is, unless they've met: then it plays on
      if (now < seconds) cancelAnimation(clock)
    }
  }, [phase, paused, pace, seconds, cpu, clock, lance, cpuShield, time])

  useEffect(() => {
    if (phase !== 'met' || paused) return
    const timer = setTimeout(() => {
      const winner = ([1, 2] as const).find((seat) => scores[seat] >= target)
      if (winner) {
        setMatch((before) => ({ ...before, phase: 'matchOver' }))
        latest.current.onMatchOver({ winner, scores, cpu, counts: counts.current })
        return
      }
      cancelAnimation(clock)
      clock.set(0)
      live.current = freshRiders(live.current)
      const riders = live.current
      setMatch((before) => ({ ...before, phase: 'ready', pass: before.pass + 1, riders, result: null, falls: {} }))
    }, MET_MS)
    return () => clearTimeout(timer)
  }, [phase, paused, scores, target, cpu, clock])

  const again = useCallback(() => {
    counts.current = noPasses()
    cancelAnimation(clock)
    clock.set(0)
    const next = newMatch()
    live.current = next.riders
    setMatch(next)
  }, [clock])

  return { ...match, clock, shield, lance, again }
}
