import { MatchConfig, PlayerId, PlayerState } from '@/types'

export function createInitialPlayers(config: MatchConfig): Record<PlayerId, PlayerState> {
  const distance = config.minPlayerDistance + Math.random() * (config.maxPlayerDistance - config.minPlayerDistance)
  const center = config.arenaWidth / 2
  const margin = 40

  const p1x = Math.max(margin, center - distance / 2)
  const p2x = Math.min(config.arenaWidth - margin, center + distance / 2)

  return {
    p1: { id: 'p1', x: p1x, facing: 'right', alive: true, isDucking: false, legHitCount: 0, armHit: false, isPinned: false, color: config.playerColors.p1, profileId: config.playerProfileIds.p1 },
    p2: { id: 'p2', x: p2x, facing: 'left', alive: true, isDucking: false, legHitCount: 0, armHit: false, isPinned: false, color: config.playerColors.p2, profileId: config.playerProfileIds.p2 }
  }
}

export function deriveFacing(selfX: number, opponentX: number): 'left' | 'right' {
  return selfX <= opponentX ? 'right' : 'left'
}
