import { act, renderHook } from '@testing-library/react-native'

import { cleanShot } from '../engine/cpu'
import type { Aim } from '../engine/types'
import { type MatchRules, useMatch } from '../useMatch'

// The cheapest turn there is, so a test decides when the CPU hits
const mockPlan = jest.fn((): { moves: string[]; aim: Aim } => ({ moves: ['duck'], aim: { angle: 1.4, power: 0.2 } }))
jest.mock('../engine/cpu', () => ({ ...jest.requireActual('../engine/cpu'), planTurn: () => mockPlan() }))

const FRIENDS: MatchRules = { arena: 'field', wind: 'none', steps: 5, target: 1, cpu: null }
const VS_CPU: MatchRules = { ...FRIENDS, cpu: 'normal' }
const SHORT: Aim = { angle: 1.4, power: 0.2 }

const start = async (rules: MatchRules) => {
  const events = { onLoose: jest.fn(), onLand: jest.fn(), onMatchOver: jest.fn() }
  const view = await renderHook(({ paused }: { paused: boolean }) => useMatch(rules, paused, events), { initialProps: { paused: false } })
  return { ...view, events }
}
const wait = (ms: number) => act(async () => void jest.advanceTimersByTime(ms))

beforeEach(() => {
  jest.useFakeTimers()
  jest.spyOn(Math, 'random').mockReturnValue(0.4)
})
afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

describe('a match', () => {
  it('passes the turn once the arrow has landed', async () => {
    const { result, events } = await start(FRIENDS)
    await act(async () => result.current.fire(SHORT))
    expect(result.current.phase).toBe('flight')
    expect(result.current.yours).toBe(false)
    await wait(1500)
    expect(events.onLand).toHaveBeenCalledTimes(1)
    await wait(1500)
    expect(result.current).toMatchObject({ phase: 'aim', yours: true })
    expect(result.current.duel.turn).toBe(2)
  })

  it('ends on the last round, reports it once, and starts again from nothing', async () => {
    const { result, events } = await start(FRIENDS)
    await act(async () => result.current.fire(cleanShot(result.current.duel)!))
    await wait(6000)
    await wait(2000)
    expect(result.current.phase).toBe('matchOver')
    expect(events.onMatchOver).toHaveBeenCalledTimes(1)
    expect(events.onMatchOver).toHaveBeenCalledWith(expect.objectContaining({ winner: 1, scores: { 1: 1, 2: 0 }, counts: expect.objectContaining({ 1: expect.objectContaining({ shots: 1, hits: 1, firstArrows: 1 }) }) }))
    await act(async () => result.current.again())
    expect(result.current).toMatchObject({ phase: 'aim', scores: { 1: 0, 2: 0 }, round: 1 })
  })

  it('has whoever lost shoot first in the next round', async () => {
    const { result } = await start({ ...FRIENDS, target: 2 })
    await act(async () => result.current.fire(cleanShot(result.current.duel)!))
    await wait(6000)
    await wait(1600)
    expect(result.current.phase).toBe('roundOver')
    await wait(1600)
    expect(result.current).toMatchObject({ phase: 'aim', round: 2, scores: { 1: 1, 2: 0 } })
    expect(result.current.duel.turn).toBe(2)
    await act(async () => result.current.fire(cleanShot(result.current.duel)!))
    await wait(6000)
    await wait(1600)
    await wait(1600)
    expect(result.current).toMatchObject({ round: 3, scores: { 1: 1, 2: 1 } })
    expect(result.current.duel.turn).toBe(1)
  })

  it('has the CPU move and shoot by itself, and not while paused', async () => {
    const { result, events, rerender } = await start(VS_CPU)
    await act(async () => result.current.fire(SHORT))
    await wait(1500)
    await wait(1300)
    expect(result.current).toMatchObject({ cpusTurn: true, yours: false })
    await act(async () => rerender({ paused: true }))
    await wait(10000)
    expect(events.onLoose).toHaveBeenCalledTimes(1)
    await act(async () => rerender({ paused: false }))
    await wait(1150)
    expect(result.current.duel.archers[2].ducking).toBe(true)
    await wait(1500)
    expect(events.onLoose).toHaveBeenCalledTimes(2)
    await wait(1500)
    await wait(1300)
    expect(result.current).toMatchObject({ yours: true, phase: 'aim' })
  })
})
