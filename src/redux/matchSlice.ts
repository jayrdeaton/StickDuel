import { createSlice, PayloadAction } from '@reduxjs/toolkit'

import { DEFAULT_MATCH_CONFIG } from '@/constants/game'
import { resolveShot, stepCostMultiplier } from '@/engine/archery'
import { getBowOriginY } from '@/engine/hitZones'
import { createInitialPlayers, deriveFacing } from '@/engine/matchSetup'
import { computeLaunch, sampleTrajectory } from '@/engine/trajectory'
import { MatchConfig, MatchState, OTHER_PLAYER, PlayerId, Vector2 } from '@/types'

function emptyTurn(activePlayer: PlayerId, turnNumber: number, config: MatchConfig): MatchState['turn'] {
  return {
    activePlayer,
    turnNumber,
    stepsRemaining: config.baseStepBudget,
    hasFiredThisTurn: false,
    ghosts: [],
    activePull: null
  }
}

const initialState: MatchState = {
  phase: 'setup',
  players: createInitialPlayers(DEFAULT_MATCH_CONFIG),
  turn: emptyTurn('p1', 1, DEFAULT_MATCH_CONFIG),
  shotLog: [],
  winner: null,
  config: DEFAULT_MATCH_CONFIG,
  pendingShot: null
}

const matchSlice = createSlice({
  name: 'match',
  initialState,
  reducers: {
    startMatch(state, action: PayloadAction<Partial<MatchConfig> | undefined>) {
      const config = { ...DEFAULT_MATCH_CONFIG, ...action.payload }
      const players = createInitialPlayers(config)
      players.p1.facing = deriveFacing(players.p1.x, players.p2.x)
      players.p2.facing = deriveFacing(players.p2.x, players.p1.x)

      state.config = config
      state.players = players
      state.turn = emptyTurn('p1', 1, config)
      state.shotLog = []
      state.winner = null
      state.pendingShot = null
      state.phase = 'turn-start'
    },

    beginAiming(state) {
      if (state.phase !== 'turn-start') return
      state.phase = 'aiming'
    },

    moveStep(state, action: PayloadAction<{ direction: 'left' | 'right' }>) {
      if (state.phase !== 'aiming') return
      const player = state.players[state.turn.activePlayer]
      if (player.isPinned) return

      const cost = stepCostMultiplier(player.legHitCount)
      if (state.turn.stepsRemaining < cost) return

      const delta = action.payload.direction === 'right' ? state.config.stepPixels : -state.config.stepPixels
      const margin = 20
      player.x = Math.min(state.config.arenaWidth - margin, Math.max(margin, player.x + delta))
      state.turn.stepsRemaining -= cost
    },

    toggleDuck(state) {
      if (state.phase !== 'aiming') return
      const player = state.players[state.turn.activePlayer]
      const cost = state.config.duckToggleStepCost
      if (state.turn.stepsRemaining < cost) return

      player.isDucking = !player.isDucking
      state.turn.stepsRemaining -= cost
    },

    updateActivePull(state, action: PayloadAction<Vector2 | null>) {
      if (state.phase !== 'aiming') return
      state.turn.activePull = action.payload
    },

    releaseDrag(state, action: PayloadAction<Vector2>) {
      if (state.phase !== 'aiming') return
      const pull = action.payload
      const pullDistance = Math.hypot(pull.x, pull.y)
      state.turn.activePull = null

      if (pullDistance < state.config.fireThresholdDistance) {
        const shooter = state.players[state.turn.activePlayer]
        const launch = computeLaunch(pull, state.config, shooter.armHit, shooter.isDucking)
        const origin: Vector2 = { x: shooter.x, y: getBowOriginY(shooter.isDucking, state.config.groundY) }
        state.turn.ghosts.push({
          path: sampleTrajectory(origin, launch.velocity, state.config, 20, 200),
          angle: launch.angleDeg,
          power: launch.power
        })
        return
      }

      const shooterId = state.turn.activePlayer
      const targetId = OTHER_PLAYER[shooterId]
      const shooter = state.players[shooterId]
      const target = state.players[targetId]

      const resolved = resolveShot({ shooter, target, pull, turnNumber: state.turn.turnNumber, config: state.config })

      state.players[targetId] = resolved.updatedTarget
      state.shotLog.push(resolved.record)
      state.turn.hasFiredThisTurn = true
      state.pendingShot = resolved.record
      if (resolved.winner) state.winner = resolved.winner
      state.phase = 'arrow-flight'
    },

    completeFlight(state) {
      if (state.phase !== 'arrow-flight') return
      state.phase = 'resolving-hit'
    },

    advanceTurn(state) {
      if (state.phase !== 'resolving-hit') return
      state.pendingShot = null

      if (state.winner) {
        state.phase = 'game-over'
        return
      }

      // Defers the actual turn handoff (facing flip, new TurnState, phase -> 'turn-start') to
      // endHandoff - this just gates on the incoming player confirming they're ready, so the same
      // shared screen isn't showing the next shot being lined up while the phone is still mid-pass.
      state.phase = 'handoff'
    },

    endHandoff(state) {
      if (state.phase !== 'handoff') return
      const nextPlayer = OTHER_PLAYER[state.turn.activePlayer]
      const nextTurnNumber = nextPlayer === 'p1' ? state.turn.turnNumber + 1 : state.turn.turnNumber
      state.players[nextPlayer].facing = deriveFacing(state.players[nextPlayer].x, state.players[state.turn.activePlayer].x)
      state.players[state.turn.activePlayer].facing = deriveFacing(state.players[state.turn.activePlayer].x, state.players[nextPlayer].x)
      state.turn = emptyTurn(nextPlayer, nextTurnNumber, state.config)
      state.phase = 'turn-start'
    },

    returnToLoadout() {
      return { ...initialState, players: createInitialPlayers(DEFAULT_MATCH_CONFIG) }
    }
  }
})

export const { startMatch, beginAiming, moveStep, toggleDuck, updateActivePull, releaseDrag, completeFlight, advanceTurn, endHandoff, returnToLoadout } = matchSlice.actions

export default matchSlice.reducer
