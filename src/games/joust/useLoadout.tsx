import { type MenuOption, OptionActions, OptionGroup, SectionedDropdown } from '@tastic/hud'
import type { GameLoadout, LoadoutOptionsProps } from '@tastic/shell'
import { useCallback, useMemo } from 'react'

import { LEVELS, OptionsBox, pick, TARGETS } from '../shared/loadout'
import type { CpuLevel, Pace } from './engine/types'
import { DEFAULT_SETTINGS, playerSettings } from './settings'

const PACES: MenuOption<Pace>[] = [
  { value: 'trot', label: 'Trot', description: 'Time to think', icon: 'speedometer-slow' },
  { value: 'canter', label: 'Canter', description: 'Quick on your feet', icon: 'speedometer-medium' },
  { value: 'gallop', label: 'Gallop', description: 'Hold on', icon: 'speedometer' }
]

const IDS = { pace: 'joustPace', target: 'joustTarget' }
const OPTION_IDS = Object.values(IDS)
const noControl = () => undefined

export function useLoadout(): GameLoadout {
  const { settings, setSettings } = playerSettings.useSettings()
  const { pace, target, cpuDifficulty: level } = settings
  // How long the match is stays the players' own to choose
  const randomize = useCallback(() => setSettings({ pace: pick(PACES) }), [setSettings])
  const reset = useCallback(() => {
    const { pace, target } = DEFAULT_SETTINGS
    setSettings({ pace, target })
  }, [setSettings])

  const options = useCallback(
    ({ host, accentColor, mutedColor, onAccentColor, dark, onRandomize, onReset, compact }: LoadoutOptionsProps) => {
      const look = { host, accentColor, mutedColor, onAccentColor, dark }
      return (
        <OptionsBox open={OPTION_IDS.includes(host.openId ?? '')}>
          {onRandomize && onReset ? <OptionActions compact={compact} onRandomize={onRandomize} onReset={onReset} color={dark ? '#FFFFFF' : '#000000'} /> : null}
          <OptionGroup compact={compact} gap={20}>
            <SectionedDropdown id={IDS.pace} icon='speedometer' accessibilityLabel='Pace' sections={[{ kind: 'single', id: 'pace', options: PACES, value: pace, onChange: (pace) => setSettings({ pace }) }]} {...look} />
            <SectionedDropdown id={IDS.target} icon='trophy-outline' accessibilityLabel='Rounds' sections={[{ kind: 'single', id: 'target', options: TARGETS, value: target, onChange: (target) => setSettings({ target }) }]} {...look} />
          </OptionGroup>
        </OptionsBox>
      )
    },
    [pace, target, setSettings]
  )
  const cpuDifficulty = useMemo(() => ({ value: level, options: LEVELS, onChange: (value: string) => setSettings({ cpuDifficulty: value as CpuLevel }) }), [level, setSettings])
  return { roundSettings: settings, options, optionIds: OPTION_IDS, randomize, reset, seatControl: noControl, cpuDifficulty }
}
