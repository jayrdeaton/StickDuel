import { MatchConfig, PlayerId } from '@/types'

// Seed values only now — a player's actual color/profile link is chosen at loadout and carried
// through MatchConfig.playerColors/playerProfileIds onto each PlayerState (matchSetup.ts). Kept
// here as DEFAULT_MATCH_CONFIG's seed and loadout.tsx's initial picker state before a profile/guest
// choice overrides it.
export const DEFAULT_PLAYER_COLOR: Record<PlayerId, string> = { p1: '#3b82f6', p2: '#ef4444' }
export const PLAYER_LABEL: Record<PlayerId, string> = { p1: 'Player 1', p2: 'Player 2' }

export const DEFAULT_MATCH_CONFIG: MatchConfig = {
  gravity: 900, // px/s^2
  maxPullDistance: 120, // px
  fireThresholdDistance: 18, // px
  powerScale: 6, // px/s of launch speed per px of pull (max launch speed = maxPullDistance * powerScale)
  groundY: 700,
  arenaWidth: 800,
  minPlayerDistance: 300,
  maxPlayerDistance: 550,
  baseStepBudget: 5,
  stepPixels: 20,
  duckToggleStepCost: 1,
  duckArcCapDegrees: 35,
  pinAngleThresholdDegrees: 60,
  armHitPowerMultiplier: 0.7,
  playerColors: DEFAULT_PLAYER_COLOR,
  playerProfileIds: { p1: null, p2: null }
}

// Archer silhouette dimensions, in px, at 1x scale (standing, not ducking).
// Total height is head diameter + torso + legs, kept in sync in hitZones.ts.
export const ARCHER_WIDTH = 34
export const HEAD_RADIUS = 9
export const TORSO_HEIGHT = 36
export const LEG_HEIGHT = 30
export const ARCHER_HEIGHT = HEAD_RADIUS * 2 + TORSO_HEIGHT + LEG_HEIGHT

export const TORSO_WIDTH = 18
export const ARM_WIDTH = 8
export const ARM_HEIGHT = 24
export const LEG_WIDTH = 10

// While ducking, torso/head compress toward the ground and arm/leg exposure shrinks sharply.
export const DUCK_HEIGHT_SCALE = 0.62
export const DUCK_LIMB_SHRINK = 0.2

export const ARROW_TIP_RADIUS = 3
export const TRAJECTORY_SAMPLE_DT_MS = 16 // ~60fps sampling for both preview & fired path
export const MAX_FLIGHT_SAMPLES = 600 // hard cap so an out-of-bounds shot can't sample forever
