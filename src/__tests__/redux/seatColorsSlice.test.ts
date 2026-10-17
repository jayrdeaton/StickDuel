import AsyncStorage from '@react-native-async-storage/async-storage'
import { profileSeatColor } from '@tastic/profile'
import { REHYDRATE } from 'redux-persist'

import { DEFAULT_PLAYER_COLOR } from '@/constants/game'
import seatColorsReducer, { defaultSeatColorsState, seatColorsActions } from '@/redux/seatColorsSlice'
import { persistConfig, persistor, store } from '@/redux/store'

const ada = { id: 'ada', color: '#3b82f6' }

function whenRehydrated() {
  return new Promise<void>((resolve) => {
    if (persistor.getState().bootstrapped) return resolve()
    const unsubscribe = persistor.subscribe(() => {
      if (!persistor.getState().bootstrapped) return
      unsubscribe()
      resolve()
    })
  })
}

describe('seatColorsSlice', () => {
  it('is mounted as seatColors, each guest seat starting on its default color', () => {
    expect(store.getState().seatColors).toEqual({ lastGuestColor: DEFAULT_PLAYER_COLOR, lastCpuColor: DEFAULT_PLAYER_COLOR.p2, profileColors: {} })
  })

  it('is saved with the rest of the store', async () => {
    expect(persistConfig.whitelist).toContain('seatColors')
    await whenRehydrated()
    store.dispatch(seatColorsActions.setLastGuestColor({ seat: 'p2', color: '#22c55e' }))
    store.dispatch(seatColorsActions.setProfileColor({ profile: ada, color: '#a855f7' }))
    await persistor.flush()
    const saved = JSON.parse((await AsyncStorage.getItem(`persist:${persistConfig.key}`)) ?? '{}')
    expect(JSON.parse(saved.seatColors)).toEqual({ lastGuestColor: { p1: DEFAULT_PLAYER_COLOR.p1, p2: '#22c55e' }, lastCpuColor: DEFAULT_PLAYER_COLOR.p2, profileColors: { ada: { color: '#a855f7', profileColor: ada.color } } })
  })

  it("keeps a profile's pick by profile id until the profile's own color is picked", () => {
    const picked = seatColorsReducer(undefined, seatColorsActions.setProfileColor({ profile: ada, color: '#a855f7' }))
    expect(profileSeatColor(ada, picked.profileColors)).toBe('#a855f7')
    expect(seatColorsReducer(picked, seatColorsActions.setProfileColor({ profile: ada, color: ada.color })).profileColors).toEqual({})
  })

  it('shows a recolored profile its new color, with no profilesActions to drop the pick', () => {
    // ArcheryDuel's roster isn't in Redux, so profileSeatColor's own check is what covers this.
    const picked = seatColorsReducer(undefined, seatColorsActions.setProfileColor({ profile: ada, color: '#a855f7' }))
    expect(profileSeatColor({ ...ada, color: '#f97316' }, picked.profileColors)).toBe('#f97316')
  })

  it('restores saved picks on rehydrate', () => {
    const saved = { ...defaultSeatColorsState, profileColors: { ada: { color: '#a855f7', profileColor: ada.color } } }
    expect(seatColorsReducer(undefined, { type: REHYDRATE, payload: { seatColors: saved } })).toEqual(saved)
  })
})
