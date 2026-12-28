import { useVibration } from '@rific/feedback-press'
import { useGatedAudioPool } from '@rific/feedback-press/audio'
import { NotificationFeedbackType } from 'expo-haptics'
import { useCallback, useMemo } from 'react'

import { hits } from './engine/flight'
import type { Shot } from './engine/types'

const DRAW = require('./sounds/draw.wav')
const LOOSE = require('./sounds/loose.wav')
const GROUND = require('./sounds/ground.wav')
const STONE = require('./sounds/stone.wav')
const HIT = require('./sounds/hit.wav')
const FALL = require('./sounds/fall.wav')
const WIN = require('./sounds/win.wav')
const LOSS = require('./sounds/loss.wav')

/** What every part of a shot sounds and feels like. Made by scripts/generate-sounds.mjs, but for the last two, the fleet's own. */
export function useFeedback() {
  const vibration = useVibration()
  const playDraw = useGatedAudioPool(DRAW, { poolSize: 1 })
  const playLoose = useGatedAudioPool(LOOSE, { poolSize: 2 })
  const playGround = useGatedAudioPool(GROUND, { poolSize: 2 })
  const playStone = useGatedAudioPool(STONE, { poolSize: 2 })
  const playHit = useGatedAudioPool(HIT, { poolSize: 2 })
  const playFall = useGatedAudioPool(FALL, { poolSize: 1 })
  const playWin = useGatedAudioPool(WIN, { poolSize: 1 })
  const playLoss = useGatedAudioPool(LOSS, { poolSize: 1 })

  const draw = useCallback(() => {
    playDraw()
    vibration.selection()
  }, [playDraw, vibration])
  const loose = useCallback(
    (shot: Shot) => {
      // A harder draw snaps higher
      playLoose({ rate: 0.85 + shot.aim.power * 0.3, volume: 0.5 + shot.aim.power * 0.5 })
      vibration.medium()
    },
    [playLoose, vibration]
  )
  const land = useCallback(
    ({ outcome }: Shot, fatal: boolean) => {
      if (outcome === 'out') return
      if (outcome === 'ground') playGround({ rate: 0.95 + Math.random() * 0.1 })
      else if (outcome === 'wall') playStone({ rate: 0.95 + Math.random() * 0.1 })
      else playHit()
      if (fatal) playFall()
      if (fatal) vibration.long()
      else if (hits(outcome)) vibration.notification(NotificationFeedbackType.Warning)
      else vibration.short()
    },
    [playGround, playStone, playHit, playFall, vibration]
  )
  const over = useCallback(
    (won: boolean) => {
      if (won) playWin()
      else playLoss()
      vibration.notification(won ? NotificationFeedbackType.Success : NotificationFeedbackType.Error)
    },
    [playWin, playLoss, vibration]
  )
  return useMemo(() => ({ draw, loose, land, over }), [draw, loose, land, over])
}
