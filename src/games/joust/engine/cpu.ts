import { HEIGHTS, LANCE_S, PACES, SHIELD_S } from './constants'
import type { CpuLevel, Height, Pace } from './types'

interface Skill {
  // Seconds before they meet that it lowers its lance, and how much that wanders
  lead: number
  spread: number
  // How often it aims where your shield isn't
  sees: number
  // How often it answers your lance coming down, and how long it takes to
  reads: number
  reaction: number
  // Times it moves its shield just to keep you guessing
  shifts: number
  // How often it guesses at a shield in the last moment, when there's no time to see
  guesses: number
}

export const SKILLS: Record<CpuLevel, Skill> = {
  easy: { lead: 1.2, spread: 0.32, sees: 0.35, reads: 0.4, reaction: 0.7, shifts: 1, guesses: 0 },
  normal: { lead: 0.85, spread: 0.2, sees: 0.65, reads: 0.65, reaction: 0.45, shifts: 2, guesses: 0.25 },
  hard: { lead: 0.6, spread: 0.13, sees: 0.85, reads: 0.8, reaction: 0.34, shifts: 3, guesses: 0.4 }
}

const pick = <T>(from: readonly T[], rng: () => number): T => from[Math.floor(rng() * from.length)]
const gaussian = (rng: () => number) => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng())

export interface CpuPlan {
  // Seconds in, each
  lanceAt: number
  shields: { at: number; height: Height }[]
}

/** What it means to do this pass, whatever you do */
export function planPass(level: CpuLevel, pace: Pace, rng: () => number = Math.random): CpuPlan {
  const { lead, spread, shifts, guesses } = SKILLS[level]
  const { seconds } = PACES[pace]
  // Sometimes too late, as a person is
  const lanceAt = Math.max(0.6, seconds - Math.max(LANCE_S * 0.8, lead + gaussian(rng) * spread))
  const shields = Array.from({ length: shifts }, () => ({ at: 0.5 + rng() * (seconds - 1.5), height: pick(HEIGHTS, rng) }))
  if (rng() < guesses) shields.push({ at: seconds - SHIELD_S - 0.03 - rng() * 0.2, height: rng() < 0.6 ? 'high' : pick(HEIGHTS, rng) })
  return { lanceAt, shields: shields.sort((a, b) => a.at - b.at) }
}

/** Where it aims, as the lance comes down: past the shield it can see, mostly high */
export function aimLance(level: CpuLevel, shield: Height, rng: () => number = Math.random): Height {
  if (rng() >= SKILLS[level].sees) return pick(HEIGHTS, rng)
  const open = HEIGHTS.filter((height) => height !== shield)
  return rng() < 0.65 ? open[0] : open[1]
}

/** How long after your lance starts down its shield follows, or null where it misses it */
export const answerLance = (level: CpuLevel, rng: () => number = Math.random): number | null => (rng() < SKILLS[level].reads ? SKILLS[level].reaction * (0.85 + rng() * 0.3) : null)
