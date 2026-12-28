import { createPackStore, type PackDefinition, type PackGameDefinition } from '@tastic/shell'

import { FONTS, titleType } from '@/constants/fonts'
import { release } from '@/constants/release'
import { archery } from '@/games/archery'
import { HeroTitle } from '@/games/archery/components/HeroTitle'

// ArcheryDuel is an app of one game on the pack shell (@tastic/shell), so another turn-based duel could join it.
export const games: readonly PackGameDefinition[] = [archery]

export const pack: PackDefinition = {
  name: 'ArcheryDuel',
  wordmark: ['Archery', 'Duel'],
  colorCaption: 'ArcheryDuel only',
  games,
  seatColors: { 1: '#2196f3', 2: '#f44336' },
  fonts: FONTS,
  titleStyle: titleType,
  HeroTitle,
  // The game opens a loadout whose first button is seat 1's
  homePlayerPicker: false,
  otaVersion: release.otaVersion
}

// The one store, saved under 'archeryduel:root', each game's keys named for the game. Never change this prefix or a key
// once the app ships: every player would start over.
export const { store, persistor } = createPackStore(pack, { keyPrefix: 'archeryduel:' })
