import { useVibration } from '@rific/feedback-press'
import { useGatedAudioPool } from '@rific/feedback-press/audio'
import { NotificationFeedbackType } from 'expo-haptics'
import { useCallback, useMemo } from 'react'

import { useOverFeedback } from '../shared/useOverFeedback'
import type { Clash } from './engine/types'

const HOOVES = require('./sounds/hooves.wav')
const HORN = require('./sounds/horn.wav')
const LANCE = require('./sounds/lance.wav')
const SHIELD = require('./sounds/shield.wav')
const CRASH = require('./sounds/crash.wav')
const CLANG = require('./sounds/clang.wav')
const FALL = require('./sounds/fall.wav')

/** What every part of a pass sounds and feels like. Made by scripts/generate-sounds.mjs. */
export function useFeedback() {
  const vibration = useVibration()
  const playHooves = useGatedAudioPool(HOOVES, { poolSize: 3 })
  const playHorn = useGatedAudioPool(HORN, { poolSize: 1 })
  const playLance = useGatedAudioPool(LANCE, { poolSize: 2 })
  const playShield = useGatedAudioPool(SHIELD, { poolSize: 2 })
  const playCrash = useGatedAudioPool(CRASH, { poolSize: 1 })
  const playClang = useGatedAudioPool(CLANG, { poolSize: 1 })
  const playFall = useGatedAudioPool(FALL, { poolSize: 1 })
  const over = useOverFeedback()

  // One stride, louder the nearer they are (0 to 1)
  const stride = useCallback((near: number) => playHooves({ rate: 0.95 + Math.random() * 0.1, volume: 0.35 + near * 0.65 }), [playHooves])
  const charge = useCallback(() => playHorn(), [playHorn])
  const lance = useCallback(
    (yours: boolean) => {
      playLance()
      if (yours) vibration.medium()
    },
    [playLance, vibration]
  )
  const shield = useCallback(
    (yours: boolean) => {
      playShield({ volume: yours ? 1 : 0.5 })
      if (yours) vibration.selection()
    },
    [playShield, vibration]
  )
  const meet = useCallback(
    ({ blows, down }: Clash) => {
      const met = [blows[1].verdict, blows[2].verdict]
      if (met.includes('hit')) playCrash()
      if (met.includes('blocked')) playClang()
      if (down.length > 0) {
        playFall()
        vibration.long()
      } else if (met.includes('blocked')) vibration.notification(NotificationFeedbackType.Warning)
    },
    [playCrash, playClang, playFall, vibration]
  )
  return useMemo(() => ({ stride, charge, lance, shield, meet, over }), [stride, charge, lance, shield, meet, over])
}
