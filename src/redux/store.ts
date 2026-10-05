import { configureStore } from '@reduxjs/toolkit'
import { createThemeReducer } from '@rific/auto-paper'

import matchReducer from './matchSlice'

export const store = configureStore({
  reducer: {
    match: matchReducer,
    theme: createThemeReducer()
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false // shotLog/path arrays are plain data, this is fine
    })
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
