import { ARCHER_WIDTH, ARM_HEIGHT, ARM_WIDTH, DUCK_HEIGHT_SCALE, DUCK_LIMB_SHRINK, HEAD_RADIUS, LEG_HEIGHT, LEG_WIDTH, TORSO_HEIGHT, TORSO_WIDTH } from '@/constants/game'
import { PlayerState } from '@/types'

export type HitZoneName = 'head' | 'torso' | 'arm' | 'leg'

export type HitZoneShape = { type: 'circle'; position: { x: number; y: number }; radius: number } | { type: 'rect'; x: number; y: number; width: number; height: number }

export interface HitZone {
  zone: HitZoneName
  shape: HitZoneShape
}

/**
 * Builds the archer's hit zones, anchored to their ground-contact x/groundY.
 * Ducking compresses the whole silhouette toward the ground and shrinks
 * arm/leg exposure sharply, per the design plan's "mostly head/torso" rule.
 */
/** Y coordinate of the bow hand (upper-torso height), used as the arrow's launch origin. */
export function getBowOriginY(isDucking: boolean, groundY: number): number {
  const heightScale = isDucking ? DUCK_HEIGHT_SCALE : 1
  const limbScale = isDucking ? DUCK_LIMB_SHRINK : 1
  const legHeight = LEG_HEIGHT * limbScale
  const torsoHeight = TORSO_HEIGHT * heightScale
  const torsoTop = groundY - legHeight - torsoHeight
  return torsoTop + torsoHeight * 0.3
}

export function getHitZones(player: PlayerState, groundY: number): HitZone[] {
  const heightScale = player.isDucking ? DUCK_HEIGHT_SCALE : 1
  const limbScale = player.isDucking ? DUCK_LIMB_SHRINK : 1
  const armDir = player.facing === 'right' ? 1 : -1

  const legHeight = LEG_HEIGHT * limbScale
  const torsoHeight = TORSO_HEIGHT * heightScale
  const headRadius = HEAD_RADIUS

  const legBottom = groundY
  const legTop = legBottom - legHeight
  const torsoTop = legTop - torsoHeight
  const headCenterY = torsoTop - headRadius

  const armWidth = ARM_WIDTH * limbScale
  const armHeight = ARM_HEIGHT * limbScale
  const armCenterX = player.x + armDir * (ARCHER_WIDTH / 2 + armWidth / 2)
  const armCenterY = torsoTop + torsoHeight * 0.3

  return [
    { zone: 'head', shape: { type: 'circle', position: { x: player.x, y: headCenterY }, radius: headRadius } },
    { zone: 'torso', shape: { type: 'rect', x: player.x - TORSO_WIDTH / 2, y: torsoTop, width: TORSO_WIDTH, height: torsoHeight } },
    { zone: 'arm', shape: { type: 'rect', x: armCenterX - armWidth / 2, y: armCenterY - armHeight / 2, width: armWidth, height: armHeight } },
    { zone: 'leg', shape: { type: 'rect', x: player.x - LEG_WIDTH / 2, y: legTop, width: LEG_WIDTH, height: legHeight } }
  ]
}
