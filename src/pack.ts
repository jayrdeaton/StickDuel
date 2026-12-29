import { createPackStore, type PackDefinition, type PackGameDefinition } from '@tastic/shell'

import { HeroTitle } from '@/components/HeroTitle'
import { FONTS, titleType } from '@/constants/fonts'
import { release } from '@/constants/release'
import { archery } from '@/games/archery'
import { joust } from '@/games/joust'

// Stick figure duels on the pack shell (@tastic/shell), in the order Home shows them.
export const games: readonly PackGameDefinition[] = [archery, joust]

export const pack: PackDefinition = {
  name: 'StickDuel',
  wordmark: ['Stick', 'Duel'],
  colorCaption: 'StickDuel only',
  games,
  seatColors: { 1: '#2196f3', 2: '#f44336' },
  fonts: FONTS,
  titleStyle: titleType,
  HeroTitle,
  // Each game opens a loadout whose first button is seat 1's
  homePlayerPicker: false,
  // Its web pages in search results and link previews.
  seo: {
    description: 'Stick figure duels against the CPU or a friend: find the range and land one arrow in Archery, or charge and unhorse your rival in Joust.'
  },
  otaVersion: release.otaVersion
}

// The one store, saved under 'stickduel:root', each game's keys named for the game. Never change this prefix or a key
// once the app ships: every player would start over.
export const { store, persistor } = createPackStore(pack, { keyPrefix: 'stickduel:' })
