import AsyncStorage from '@react-native-async-storage/async-storage'
import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { createThemeReducer } from '@rific/auto-paper'
import { keepAwakeReducer } from '@rific/core'
import { defaultSoundSettings, hapticReducer, soundReducer, type SoundSettings } from '@rific/feedback-press'
import { persistReducer, persistStore } from 'redux-persist'

import achievementsReducer from './achievementsSlice'
import matchReducer from './matchSlice'
import seatColorsReducer from './seatColorsSlice'

const AMBER = '#f5a623'

// @rific/feedback-press's own soundReducer defaults `enabled` to true unconditionally (that
// default isn't published with the dev-only override yet). Wrap it so a fresh install with no
// persisted preference (redux-persist finds nothing in AsyncStorage for the `sound` key) defaults
// muted in dev/simulator builds so Claude/local testing doesn't blast audio; production builds
// still default to sound on. All actual action handling still delegates to the package's reducer.
const initialSoundSettings: SoundSettings = { ...defaultSoundSettings, enabled: !__DEV__ }
const appSoundReducer = (state: SoundSettings = initialSoundSettings, action: { type: string }): SoundSettings => soundReducer(state, action)

const rootReducer = combineReducers({
  match: matchReducer,
  // Seeded with the app's long-standing cold-boot theme; the Settings dialog's Appearance picker
  // changes it from there.
  theme: createThemeReducer({ appearance: 'dark', color: AMBER }),
  haptic: hapticReducer,
  sound: appSoundReducer,
  // @rific/core's Keep Awake setting (see _layout.tsx's KeepAwakeBridge), under the namespace its
  // REHYDRATE handling expects.
  keepAwake: keepAwakeReducer,
  achievements: achievementsReducer,
  // The loadout's per-seat color memory (see seatColorsSlice.ts).
  seatColors: seatColorsReducer
})

export const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  // redux-persist defaults `timeout` to 5000ms: a failsafe setTimeout scheduled on every PERSIST
  // dispatch to force-resolve rehydrate if storage never responds. It's never cleared once
  // rehydrate resolves normally (only guarded by an internal `_sealed` flag), so it sits as a
  // pending timer for up to 5s after every store creation - under Jest that's a real open handle
  // ("A worker process has failed to exit gracefully"), confirmed via `jest --detectOpenHandles`
  // pointing straight at persistReducer.js's setTimeout. Disabling it (falsy timeout skips the
  // setTimeout call entirely) is redux-persist's own documented way to opt out; AsyncStorage reads
  // failing to ever resolve at all isn't a failure mode worth a 5s failsafe for.
  timeout: 0,
  // Only the theme, feedback-press and Keep Awake settings persist through Redux (read back by
  // _layout.tsx's ThemeBridge/FeedbackBridge/KeepAwakeBridge). `match` is per-match state that must
  // never survive a relaunch. Stats and achievements persist here too (redux/achievementsSlice.ts),
  // and so do the loadout's seat colors (redux/seatColorsSlice.ts); the game's own settings and
  // profiles persist through their own AsyncStorage-backed providers (see hooks/).
  whitelist: ['theme', 'haptic', 'sound', 'achievements', 'seatColors', 'keepAwake']
}

const persistedReducer = persistReducer(persistConfig, rootReducer)

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false // shotLog/path arrays are plain data, this is fine (and covers redux-persist's own actions)
    })
})

export const persistor = persistStore(store)
export type RootState = ReturnType<typeof rootReducer>
export type AppDispatch = typeof store.dispatch
