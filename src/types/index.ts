export type PlayerId = 'p1' | 'p2'

export interface Vector2 {
  x: number
  y: number
}

export interface MatchConfig {
  gravity: number // px/s^2 downward accel
  maxPullDistance: number // px, caps draw strength
  fireThresholdDistance: number // px, below this on release = relax/cancel, not fire
  powerScale: number // pull distance -> launch speed (px/s at maxPullDistance)
  groundY: number
  arenaWidth: number
  minPlayerDistance: number // randomized start distance bounds
  maxPlayerDistance: number
  baseStepBudget: number // steps available per turn
  stepPixels: number // px moved per step
  duckToggleStepCost: number // flat cost to toggle duck
  duckArcCapDegrees: number // max upward launch angle while ducked
  pinAngleThresholdDegrees: number // impact angle (from horizontal) needed for a foot-pin
  armHitPowerMultiplier: number // applied to draw power once arm is hit
  playerColors: Record<PlayerId, string> // chosen at loadout, carried onto each PlayerState below
  playerProfileIds: Record<PlayerId, string | null> // linked @tastic/profile id per seat, if any
}

export interface PlayerState {
  id: PlayerId
  x: number
  facing: 'left' | 'right' // derived each turn from opponent's x
  alive: boolean
  isDucking: boolean
  legHitCount: number // 0, 1, 2 -> stepCostMultiplier 1, 2, 4
  armHit: boolean // true -> powerMultiplier applied
  isPinned: boolean // permanent, blocks all movement
  color: string
  profileId: string | null
}

export interface TrajectoryGhost {
  path: Vector2[] // sampled arc points from a relaxed pull
  angle: number
  power: number
}

export interface TurnState {
  activePlayer: PlayerId
  turnNumber: number
  stepsRemaining: number // reset to baseStepBudget at turn start
  hasFiredThisTurn: boolean
  ghosts: TrajectoryGhost[] // cleared at turn start, one per relaxed pull
  activePull: Vector2 | null // live, while finger is down
}

export type ShotOutcome = 'miss' | 'hit-head' | 'hit-torso' | 'hit-arm' | 'hit-leg' | 'hit-foot-pin'

export interface ShotRecord {
  turnNumber: number
  playerId: PlayerId
  origin: Vector2 // accounts for duck (lower origin)
  path: Vector2[] // the actual fired trajectory
  outcome: ShotOutcome
  wasDucking: boolean
}

export type MatchPhase = 'setup' | 'turn-start' | 'aiming' | 'arrow-flight' | 'resolving-hit' | 'handoff' | 'game-over'

export interface MatchState {
  phase: MatchPhase
  players: Record<PlayerId, PlayerState>
  turn: TurnState
  shotLog: ShotRecord[] // permanent, full-match history for recap
  winner: PlayerId | null
  config: MatchConfig
  pendingShot: ShotRecord | null // the just-resolved shot, held for the arrow-flight/resolving-hit animation
}

export const OTHER_PLAYER: Record<PlayerId, PlayerId> = { p1: 'p2', p2: 'p1' }
