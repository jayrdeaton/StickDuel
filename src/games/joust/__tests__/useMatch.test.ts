import { act, renderHook } from '@testing-library/react-native'

import { LANCE_S, PACES } from '../engine/constants'
import type { CpuPlan } from '../engine/cpu'
import { type MatchRules, READY_MS, useMatch } from '../useMatch'

const mockPlan = jest.fn((): CpuPlan => ({ lanceAt: 3, shields: [{ at: 1, height: 'low' }] }))
const mockAnswer = jest.fn((): number | null => null)
jest.mock('../engine/cpu', () => ({ ...jest.requireActual('../engine/cpu'), planPass: () => mockPlan(), aimLance: () => 'middle', answerLance: () => mockAnswer() }))

const FRIENDS: MatchRules = { pace: 'canter', target: 1, cpu: null }
const VS_CPU: MatchRules = { ...FRIENDS, cpu: 'normal' }
const CHARGE_MS = PACES.canter.seconds * 1000

const start = async (rules: MatchRules) => {
  const events = { onCharge: jest.fn(), onShield: jest.fn(), onLance: jest.fn(), onMeet: jest.fn(), onMatchOver: jest.fn() }
  const view = await renderHook(({ paused }: { paused: boolean }) => useMatch(rules, paused, events), { initialProps: { paused: false } })
  return { ...view, events }
}
const wait = (ms: number) => act(async () => void jest.advanceTimersByTime(ms))

beforeEach(() => jest.useFakeTimers())
afterEach(() => {
  jest.useRealTimers()
  mockAnswer.mockReturnValue(null)
})

describe('a match', () => {
  it('takes both riders at once, and ends on the last pass', async () => {
    const { result, events } = await start(FRIENDS)
    await act(async () => {
      result.current.lance(1, 'high')
      result.current.shield(2, 'low')
    })
    // Nobody strikes before the charge, but a shield can move
    expect(result.current.riders).toMatchObject({ 1: { lance: null }, 2: { shield: 'low' } })
    await wait(READY_MS)
    await wait(1000)
    await act(async () => {
      result.current.lance(1, 'high')
      result.current.lance(2, 'middle')
      result.current.lance(1, 'low')
    })
    expect(events.onLance).toHaveBeenCalledTimes(2)
    await wait(CHARGE_MS)
    expect(result.current).toMatchObject({ phase: 'met', scores: { 1: 1, 2: 0 }, result: { winner: 1, blows: { 2: { verdict: 'blocked' } } } })
    expect(result.current.falls[2]?.length).toBeGreaterThan(1)
    await wait(3000)
    expect(result.current.phase).toBe('matchOver')
    expect(events.onMatchOver).toHaveBeenCalledTimes(1)
    expect(events.onMatchOver).toHaveBeenCalledWith(expect.objectContaining({ winner: 1, counts: { 1: expect.objectContaining({ passes: 1, unhorsed: 1, blocks: 1 }), 2: expect.objectContaining({ unhorsed: 0, blocks: 0 }) } }))
    await act(async () => result.current.again())
    expect(result.current).toMatchObject({ phase: 'ready', pass: 1, scores: { 1: 0, 2: 0 } })
  })

  it('rides again where nobody won, with the shields where they were', async () => {
    const { result } = await start(FRIENDS)
    await act(async () => result.current.shield(1, 'high'))
    await wait(READY_MS)
    await wait(CHARGE_MS)
    expect(result.current).toMatchObject({ phase: 'met', result: { winner: null, down: [] } })
    await wait(3000)
    expect(result.current).toMatchObject({ phase: 'ready', pass: 2, riders: { 1: { shield: 'high', lance: null } } })
  })

  it('stops the charge while paused, and judges a strike by the charge and not the clock on the wall', async () => {
    const { result, rerender } = await start(FRIENDS)
    await wait(READY_MS)
    await wait(1000)
    await act(async () => rerender({ paused: true }))
    await wait(60000)
    expect(result.current.phase).toBe('charge')
    await act(async () => rerender({ paused: false }))
    await wait(CHARGE_MS - 1000 - LANCE_S * 1000 - 50)
    await act(async () => result.current.lance(1, 'high'))
    expect(result.current.riders[1].lance?.at).toBeCloseTo(PACES.canter.seconds - LANCE_S - 0.05, 2)
    await wait(1000)
    expect(result.current.result?.blows[1]).toMatchObject({ verdict: 'hit', sharp: true })
  })
})

describe('against the CPU', () => {
  it('has it move its shield and strike when it planned to, through a pause', async () => {
    const { result, rerender, events } = await start(VS_CPU)
    await wait(READY_MS)
    await wait(1100)
    expect(result.current.riders[2].shield).toBe('low')
    await act(async () => rerender({ paused: true }))
    await wait(10000)
    expect(events.onLance).not.toHaveBeenCalled()
    await act(async () => rerender({ paused: false }))
    await wait(2000)
    expect(result.current.riders[2].lance?.height).toBe('middle')
  })

  it('has it answer a lance it sees coming, one still on its way when the match is paused too', async () => {
    mockAnswer.mockReturnValue(0.5)
    const { result, rerender } = await start(VS_CPU)
    await wait(READY_MS)
    await wait(1500)
    await act(async () => result.current.lance(1, 'high'))
    await wait(300)
    await act(async () => rerender({ paused: true }))
    await wait(5000)
    expect(result.current.riders[2].shield).toBe('low')
    await act(async () => rerender({ paused: false }))
    await wait(300)
    expect(result.current.riders[2].shield).toBe('high')
  })
})
