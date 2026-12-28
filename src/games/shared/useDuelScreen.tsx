import { useAutoPaperTheme } from '@rific/auto-paper'
import { useKeepAwake } from '@rific/core'
import { type AchievementDefinition, broadcastDeviceUnlocks } from '@tastic/achievements'
import { ConfirmDialog, useQuitConfirmation } from '@tastic/hud'
import { MatchChips, safeBack, type Seat, SettingsDialog, useBackBlock, useGuideCovering, useProfiles, useUnlockToasts } from '@tastic/shell'
import { useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import { sceneryFor } from './scenery'
import { CPU_SEAT } from './seats'

// Room at the window's edge, and the shell's corner chips, which the scores sit between
export const EDGE = 8
export const CHIP = 48

interface Unlocks<Stats> {
  device: AchievementDefinition<Stats>[]
  profiles: Partial<Record<Seat, AchievementDefinition<Stats>[]>>
}

/** What every duel's play screen has round its field: who's playing, what holds the game, and recording a match */
export function useDuelScreen(cpu: boolean) {
  const { colors, dark } = useAutoPaperTheme()
  useKeepAwake('game')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [away, setAway] = useState(false)
  useEffect(() => {
    const heard = AppState.addEventListener('change', (state) => setAway(state !== 'active'))
    return () => heard.remove()
  }, [])
  const covering = useGuideCovering()
  const underWayRef = useRef(false)
  const quitting = useQuitConfirmation(() => underWayRef.current, safeBack)

  const { profiles, lastSelected } = useProfiles()
  const showUnlocks = useUnlockToasts()
  const profileOf = (seat: Seat) => (cpu && seat === CPU_SEAT ? undefined : profiles.find(({ id }) => id === lastSelected[seat]))
  const nameOf = (seat: Seat) => (cpu && seat === CPU_SEAT ? 'CPU' : (profileOf(seat)?.name ?? (cpu ? 'You' : `Player ${seat}`)))
  /** Saves a finished match for the people who played it, and shows what they unlocked */
  function record<Stats>(winner: Seat, save: (ids: Partial<Record<Seat, string>>) => Unlocks<Stats>) {
    const people: Seat[] = cpu ? [1] : [1, 2]
    const ids: Partial<Record<Seat, string>> = {}
    const names: Partial<Record<Seat, string>> = {}
    for (const seat of people) {
      const profile = profileOf(seat)
      if (profile) [ids[seat], names[seat]] = [profile.id, profile.name]
    }
    const unlocked = save(ids)
    showUnlocks(broadcastDeviceUnlocks(people, unlocked.profiles, unlocked.device, ids, { winners: cpu ? undefined : [winner] }), people, names)
  }

  return {
    // Under Settings, a question, the guide, or with the app away
    paused: settingsOpen || quitting.confirmVisible || covering || away,
    scenery: sceneryFor(dark),
    dark,
    seatColors: { 1: colors.primary, 2: colors.secondary },
    onSeatColors: { 1: colors.onPrimary, 2: colors.onSecondary },
    nameOf,
    // "You Win!", "Ann Wins!"
    title: (seat: Seat, verb: string) => (nameOf(seat) === 'You' ? `You ${verb}!` : `${nameOf(seat)} ${verb}s!`),
    record,
    chrome: { settingsOpen, setSettingsOpen, underWayRef, ...quitting }
  }
}

interface DuelChromeProps {
  chrome: ReturnType<typeof useDuelScreen>['chrome']
  // Anything to lose by leaving
  begun: boolean
  // The chips step aside, for play that can't be looked away from
  playing: boolean
}

/** Back and Settings over the field, and the question before a match is lost */
export function DuelChrome({ chrome, begun, playing }: DuelChromeProps) {
  const { settingsOpen, setSettingsOpen, underWayRef, confirmVisible, requestBack, cancelBack } = chrome
  useEffect(() => {
    underWayRef.current = begun
  })
  const quit = useBackBlock(begun, requestBack)
  return (
    <>
      <MatchChips playing={playing} faceToFace={false} onBack={requestBack} onSettings={() => setSettingsOpen(true)} />
      <SettingsDialog visible={settingsOpen} onDismiss={() => setSettingsOpen(false)} />
      <ConfirmDialog visible={confirmVisible} title='Quit Match?' message='This match will be lost.' confirmLabel='Quit' cancelLabel='Keep Playing' icon='alert-circle-outline' destructive={false} onConfirm={quit} onCancel={cancelBack} />
    </>
  )
}
