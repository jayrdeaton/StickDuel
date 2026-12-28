import { planTurn } from '../engine/cpu'
import { type DuelRules, nextTurn, shoot, startDuel, step, toggleDuck } from '../engine/duel'
import { seeded } from '../engine/seeded'
import type { CpuLevel } from '../engine/types'

describe('the CPU', () => {
  // A round played out between a level and itself: how many shots until someone's down
  const shotsToWin = (level: CpuLevel, seed: number) => {
    const rng = seeded(seed)
    const rules: DuelRules = { arena: 'mixed', wind: 'breeze', steps: 5 }
    let duel = startDuel(rules, 1, rng)
    while (!duel.winner && duel.turns < 200) {
      const { moves, aim } = planTurn(duel, level, rng)
      for (const move of moves) duel = move === 'duck' ? toggleDuck(duel) : step(duel, move === 'left' ? -1 : 1)
      duel = nextTurn(shoot(duel, aim).duel, rules, rng)
    }
    return duel.turns
  }
  const average = (level: CpuLevel) => Array.from({ length: 60 }, (_, i) => shotsToWin(level, i + 1)).reduce((a, b) => a + b, 0) / 60

  it('gets better by level, and always finishes', () => {
    const [easy, normal, hard] = (['easy', 'normal', 'hard'] as const).map(average)
    if (process.env.BALANCE) process.stdout.write(`shots a round: easy ${easy.toFixed(1)}, normal ${normal.toFixed(1)}, hard ${hard.toFixed(1)}\n`)
    expect(easy).toBeGreaterThan(normal)
    expect(normal).toBeGreaterThan(hard)
    expect(hard).toBeGreaterThan(2)
    expect(easy).toBeLessThan(20)
  })
})
