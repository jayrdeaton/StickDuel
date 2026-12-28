import { type MenuOption, OptionActions, OptionGroup, SectionedDropdown } from '@tastic/hud'
import type { GameLoadout, LoadoutOptionsProps } from '@tastic/shell'
import { useCallback, useMemo } from 'react'
import { StyleSheet, View } from 'react-native'

import type { ArenaChoice, CpuLevel, WindChoice } from './engine/types'
import { type AimGuide, DEFAULT_SETTINGS, playerSettings } from './settings'

const ARENAS: MenuOption<ArenaChoice>[] = [
  { value: 'mixed', label: 'Mixed', description: 'A new place every round', icon: 'shuffle-variant' },
  { value: 'field', label: 'Field', description: 'Flat, with nothing in the way', icon: 'grass' },
  { value: 'wall', label: 'Wall', description: 'Shoot over it', icon: 'wall' },
  { value: 'hill', label: 'Hill', description: 'A rise between you', icon: 'terrain' },
  { value: 'cliff', label: 'Cliff', description: 'One archer has the high ground', icon: 'stairs' }
]
const WINDS: MenuOption<WindChoice>[] = [
  { value: 'none', label: 'Calm', description: 'Arrows fly true', icon: 'weather-sunny' },
  { value: 'breeze', label: 'Breeze', description: 'Changes every turn', icon: 'weather-windy' },
  { value: 'gale', label: 'Gale', description: 'Aim well off', icon: 'weather-tornado' }
]
const TARGETS: MenuOption<number>[] = [
  { value: 1, label: '1 Round', description: 'Sudden death', icon: 'numeric-1-circle-outline' },
  { value: 2, label: 'First to 2', icon: 'numeric-2-circle-outline' },
  { value: 3, label: 'First to 3', icon: 'numeric-3-circle-outline' },
  { value: 5, label: 'First to 5', icon: 'numeric-5-circle-outline' }
]
const STEPS: MenuOption<number>[] = [
  { value: 0, label: 'No Steps', description: 'Stand your ground', icon: 'shoe-print' },
  { value: 3, label: '3 Steps', icon: 'walk' },
  { value: 5, label: '5 Steps', icon: 'run' },
  { value: 8, label: '8 Steps', icon: 'run-fast' }
]
const GUIDES: MenuOption<AimGuide>[] = [
  { value: 'off', label: 'No Guide', description: 'Nothing but the bow', icon: 'eye-off-outline' },
  { value: 'short', label: 'Short Guide', description: 'How the arrow leaves', icon: 'eye-outline' },
  { value: 'long', label: 'Long Guide', description: 'More of its flight', icon: 'eye-plus-outline' }
]
const LEVELS: MenuOption<string>[] = [
  { value: 'easy', label: 'Easy', icon: 'emoticon-happy-outline' },
  { value: 'normal', label: 'Medium', icon: 'emoticon-neutral-outline' },
  { value: 'hard', label: 'Hard', icon: 'emoticon-devil-outline' }
]

const IDS = { arena: 'archeryArena', wind: 'archeryWind', target: 'archeryTarget', steps: 'archerySteps', guide: 'archeryGuide' }
const OPTION_IDS = Object.values(IDS)
const pick = <T extends string | number>(options: MenuOption<T>[]): T => options[Math.floor(Math.random() * options.length)].value
const noControl = () => undefined

export function useLoadout(): GameLoadout {
  const { settings, setSettings } = playerSettings.useSettings()
  const { arena, wind, target, steps, guide, cpuDifficulty: level } = settings
  // The place and the weather. How long the match is, and how much help, are the players' own to choose
  const randomize = useCallback(() => setSettings({ arena: pick(ARENAS.slice(1)), wind: pick(WINDS), steps: pick(STEPS) }), [setSettings])
  const reset = useCallback(() => {
    const { arena, wind, target, steps, guide } = DEFAULT_SETTINGS
    setSettings({ arena, wind, target, steps, guide })
  }, [setSettings])

  const options = useCallback(
    ({ host, accentColor, mutedColor, onAccentColor, dark, onRandomize, onReset, compact }: LoadoutOptionsProps) => {
      const look = { host, accentColor, mutedColor, onAccentColor, dark }
      return (
        <View style={[styles.container, OPTION_IDS.includes(host.openId ?? '') && styles.open]}>
          {onRandomize && onReset ? <OptionActions compact={compact} onRandomize={onRandomize} onReset={onReset} color={dark ? '#FFFFFF' : '#000000'} /> : null}
          <OptionGroup compact={compact} gap={20}>
            <SectionedDropdown id={IDS.arena} icon='terrain' accessibilityLabel='Arena' sections={[{ kind: 'single', id: 'arena', options: ARENAS, value: arena, onChange: (arena) => setSettings({ arena }) }]} {...look} />
            <SectionedDropdown id={IDS.wind} icon='weather-windy' accessibilityLabel='Wind' sections={[{ kind: 'single', id: 'wind', options: WINDS, value: wind, onChange: (wind) => setSettings({ wind }) }]} {...look} />
            <SectionedDropdown id={IDS.target} icon='trophy-outline' accessibilityLabel='Rounds' sections={[{ kind: 'single', id: 'target', options: TARGETS, value: target, onChange: (target) => setSettings({ target }) }]} {...look} />
            <SectionedDropdown id={IDS.steps} icon='walk' accessibilityLabel='Steps a Turn' sections={[{ kind: 'single', id: 'steps', options: STEPS, value: steps, onChange: (steps) => setSettings({ steps }) }]} {...look} />
            <SectionedDropdown id={IDS.guide} icon='eye-outline' accessibilityLabel='Aim Guide' sections={[{ kind: 'single', id: 'guide', options: GUIDES, value: guide, onChange: (guide) => setSettings({ guide }) }]} {...look} />
          </OptionGroup>
        </View>
      )
    },
    [arena, wind, target, steps, guide, setSettings]
  )
  const cpuDifficulty = useMemo(() => ({ value: level, options: LEVELS, onChange: (value: string) => setSettings({ cpuDifficulty: value as CpuLevel }) }), [level, setSettings])
  return { roundSettings: settings, options, optionIds: OPTION_IDS, randomize, reset, seatControl: noControl, cpuDifficulty }
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 4 },
  // An open menu has to paint above the seats after it
  open: { zIndex: 100 }
})
