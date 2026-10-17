import { createSeatColorsSlice, type SeatColorsState as SeatColorsStateGeneric } from '@tastic/profile'

import { DEFAULT_PLAYER_COLOR } from '@/constants/game'
import type { PlayerId } from '@/types'

// The loadout's per-seat color memory: a thin binding over @tastic/profile's createSeatColorsSlice
// (see its doc for each field: a guest seat's last color, and each profile's own color pick in
// ArcheryDuel, kept by profile id and read through profileSeatColor). `lastCpuColor` is part of the
// shared shape but unused here: both seats are always people.
//
// The factory's reducer also drops a pick on @tastic/profile's profilesActions (a profile deleted,
// or given a new color of its own), but ArcheryDuel's roster isn't in Redux (hooks/useProfiles.tsx
// is an AsyncStorage-backed provider), so those never fire here. Nothing is lost: profileSeatColor
// only uses a pick while the profile still has the color it was picked against, so a recolored
// profile shows its new color anyway, and a deleted profile's pick is a harmless leftover nothing
// reads.
export type SeatColorsState = SeatColorsStateGeneric<PlayerId>

export const defaultSeatColorsState: SeatColorsState = {
  lastGuestColor: { p1: DEFAULT_PLAYER_COLOR.p1, p2: DEFAULT_PLAYER_COLOR.p2 },
  lastCpuColor: DEFAULT_PLAYER_COLOR.p2,
  profileColors: {}
}

const { actions, reducer } = createSeatColorsSlice<PlayerId>('archeryduel', defaultSeatColorsState)

export const seatColorsActions = actions
export default reducer
