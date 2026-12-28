import type { Seat } from '@tastic/shell'
import { useCallback, useEffect, useRef, useState } from 'react'
import { cancelAnimation, Easing, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'

import { groundY } from './engine/arena'
import { FULL_PULL } from './engine/constants'
import { planTurn } from './engine/cpu'
import { type DuelRules, nextTurn, shoot, startDuel, step, toggleDuck } from './engine/duel'
import { fallFrames } from './engine/fall'
import { otherSeat } from './engine/flight'
import { restPose } from './engine/pose'
import type { Aim, CpuLevel, Duel, Shot, Vec } from './engine/types'
import { countShot, type MatchResult, noShots } from './stats'

// aim: the turn's archer is moving and drawing, a person or the CPU. roundOver: the loser's down, the next round about to start.
export type Phase = 'aim' | 'flight' | 'landed' | 'roundOver' | 'matchOver'

export interface MatchRules extends DuelRules {
  target: number
  // Null between two people
  cpu: CpuLevel | null
}

interface Match {
  duel: Duel
  // What the arrow in the air will leave behind
  next: Duel | null
  shot: Shot | null
  fall: number[][] | null
  phase: Phase
  scores: Record<Seat, number>
  round: number
}

export interface MatchEvents {
  onLoose: (shot: Shot) => void
  onLand: (shot: Shot, fatal: boolean) => void
  onMatchOver: (result: MatchResult) => void
}

export const CPU_SEAT: Seat = 2
// Long enough for the camera to have come across to it
const CPU_LOOK_MS = 1100
const CPU_STEP_MS = 330
const CPU_DRAW_MS = 800
const CPU_HOLD_MS = 260
const LANDED_MS = 1200
const FALL_MS = 1500
const ROUND_OVER_MS = 1500
const SINCE_S = 3

const newMatch = (rules: DuelRules): Match => ({ duel: startDuel(rules, 1), next: null, shot: null, fall: null, phase: 'aim', scores: { 1: 0, 2: 0 }, round: 1 })

/** A match, one arrow at a time. The engine decides a shot the moment it's loosed; this plays it out and then moves on. */
export function useMatch(rules: MatchRules, paused: boolean, events: MatchEvents) {
  const [match, setMatch] = useState(() => newMatch(rules))
  const { duel, phase, shot } = match
  // The CPU's steps before its shot, shown as it takes them
  const [cpuMoved, setCpuMoved] = useState<Duel | null>(null)
  const cpusTurn = rules.cpu !== null && duel.turn === CPU_SEAT

  const pull = useSharedValue<Vec>({ x: 0, y: 0 })
  const flight = useSharedValue(0)
  const since = useSharedValue(SINCE_S)

  const shots = useRef(noShots())
  const taken = useRef<Record<Seat, number>>({ 1: 0, 2: 0 })
  const latest = useRef(events)
  useEffect(() => {
    latest.current = events
  })

  const loose = useCallback(
    (from: Duel, aim: Aim) => {
      const { duel: next, shot } = shoot(from, aim)
      const { seat } = shot
      taken.current[seat] += 1
      shots.current[seat] = countShot(shots.current[seat], shot, next.winner === seat, taken.current[seat] === 1)
      pull.set({ x: 0, y: 0 })
      flight.set(0)
      flight.set(withTiming(shot.duration, { duration: shot.duration * 1000, easing: Easing.linear }))
      latest.current.onLoose(shot)
      setMatch((before) => ({ ...before, duel: from, next, shot, fall: null, phase: 'flight' }))
    },
    [flight, pull]
  )

  // The CPU looks, moves, draws the bow as a person would, and lets go
  useEffect(() => {
    if (phase !== 'aim' || !cpusTurn || paused || rules.cpu === null) return
    const { moves, aim } = planTurn(duel, rules.cpu)
    const timers: ReturnType<typeof setTimeout>[] = []
    let moved = duel
    moves.forEach((move, i) => {
      moved = move === 'duck' ? toggleDuck(moved) : step(moved, move === 'left' ? -1 : 1)
      const after = moved
      // The duel itself waits for the shot: putting each step in it would start this effect over
      timers.push(setTimeout(() => setCpuMoved(after), CPU_LOOK_MS + CPU_STEP_MS * i))
    })
    const drawAt = CPU_LOOK_MS + CPU_STEP_MS * moves.length
    const reach = aim.power * FULL_PULL
    const pulled = { x: -moved.archers[CPU_SEAT].facing * Math.cos(aim.angle) * reach, y: Math.sin(aim.angle) * reach }
    pull.set(withDelay(drawAt, withTiming(pulled, { duration: CPU_DRAW_MS, easing: Easing.inOut(Easing.quad) })))
    timers.push(
      setTimeout(
        () => {
          setCpuMoved(null)
          loose(moved, aim)
        },
        drawAt + CPU_DRAW_MS + CPU_HOLD_MS
      )
    )
    return () => {
      timers.forEach(clearTimeout)
      setCpuMoved(null)
      cancelAnimation(pull)
      pull.set({ x: 0, y: 0 })
    }
  }, [phase, cpusTurn, paused, rules.cpu, duel, loose, pull])

  useEffect(() => {
    if (phase !== 'flight' || !shot) return
    const timer = setTimeout(() => {
      setMatch((before) => {
        if (!before.next || !before.shot) return before
        const { shot, next } = before
        const hurt = before.duel.archers[otherSeat(shot.seat)]
        const fatal = shot.outcome === 'head' || shot.outcome === 'torso'
        const fall = fatal ? fallFrames(restPose(hurt), { x: hurt.x, y: groundY(next.arena, hurt.x) }, next.arena, shot.outcome as 'head' | 'torso', { x: shot.velocity.x + shot.wind * shot.duration, y: Math.sin(shot.endAngle) * 500 }) : null
        const scores = next.winner ? { ...before.scores, [next.winner]: before.scores[next.winner] + 1 } : before.scores
        return { ...before, duel: next, next: null, fall, scores, phase: 'landed' }
      })
      since.set(0)
      since.set(withTiming(SINCE_S, { duration: SINCE_S * 1000, easing: Easing.linear }))
      latest.current.onLand(shot, shot.outcome === 'head' || shot.outcome === 'torso')
    }, shot.duration * 1000)
    return () => clearTimeout(timer)
  }, [phase, shot, since])

  useEffect(() => {
    if (phase !== 'landed' || paused) return
    const { winner } = duel
    const timer = setTimeout(
      () => {
        if (!winner) setMatch((before) => ({ ...before, duel: nextTurn(before.duel, rules), shot: null, phase: 'aim' }))
        else if (match.scores[winner] < rules.target) setMatch((before) => ({ ...before, phase: 'roundOver' }))
        else {
          setMatch((before) => ({ ...before, phase: 'matchOver' }))
          latest.current.onMatchOver({ winner, scores: match.scores, cpu: rules.cpu, shots: shots.current })
        }
      },
      winner ? FALL_MS : LANDED_MS
    )
    return () => clearTimeout(timer)
  }, [phase, paused, duel, match.scores, rules])

  useEffect(() => {
    if (phase !== 'roundOver' || paused) return
    const timer = setTimeout(() => {
      taken.current = { 1: 0, 2: 0 }
      // Whoever lost shoots first
      setMatch((before) => ({ ...before, duel: startDuel(rules, before.duel.winner ? otherSeat(before.duel.winner) : 1), shot: null, fall: null, phase: 'aim', round: before.round + 1 }))
    }, ROUND_OVER_MS)
    return () => clearTimeout(timer)
  }, [phase, paused, rules])

  const yours = phase === 'aim' && !cpusTurn && !paused
  const move = useCallback((direction: 1 | -1) => setMatch((before) => ({ ...before, duel: step(before.duel, direction) })), [])
  const duck = useCallback(() => setMatch((before) => ({ ...before, duel: toggleDuck(before.duel) })), [])
  const fire = useCallback((aim: Aim) => loose(duel, aim), [loose, duel])
  const again = useCallback(() => {
    shots.current = noShots()
    taken.current = { 1: 0, 2: 0 }
    setMatch(newMatch(rules))
  }, [rules])

  return { ...match, duel: cpuMoved ?? duel, cpusTurn, yours, pull, flight, since, move, duck, fire, again }
}
