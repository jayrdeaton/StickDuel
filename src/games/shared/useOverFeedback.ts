import { useVibration } from '@rific/feedback-press'
import { useGatedAudioPool } from '@rific/feedback-press/audio'
import { NotificationFeedbackType } from 'expo-haptics'
import { useCallback } from 'react'

// The fleet's own
const WIN = require('./sounds/win.wav')
const LOSS = require('./sounds/loss.wav')

/** The end of a match */
export function useOverFeedback() {
  const vibration = useVibration()
  const playWin = useGatedAudioPool(WIN, { poolSize: 1 })
  const playLoss = useGatedAudioPool(LOSS, { poolSize: 1 })
  return useCallback(
    (won: boolean) => {
      if (won) playWin()
      else playLoss()
      vibration.notification(won ? NotificationFeedbackType.Success : NotificationFeedbackType.Error)
    },
    [playWin, playLoss, vibration]
  )
}
