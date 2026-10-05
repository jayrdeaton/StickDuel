import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, ReactNode, useContext, useEffect, useState } from 'react'

import { markReady } from '@/utils/splashGate'

const STORAGE_KEY = 'archeryduel.settings'

export interface GameSettings {
  deferBottomEdgeGestures: boolean
}

const DEFAULT_SETTINGS: GameSettings = {
  deferBottomEdgeGestures: true
}

interface GameSettingsContextValue {
  settings: GameSettings
  setSettings: (update: Partial<GameSettings>) => void
  loaded: boolean
}

const GameSettingsContext = createContext<GameSettingsContextValue | null>(null)

export function GameSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettingsState] = useState<GameSettings>(DEFAULT_SETTINGS)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setSettingsState((prev) => ({ ...prev, ...JSON.parse(raw) }))
      })
      .finally(() => {
        setLoaded(true)
        markReady('settings')
      })
  }, [])

  function setSettings(update: Partial<GameSettings>) {
    setSettingsState((prev) => {
      const next = { ...prev, ...update }
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }

  return <GameSettingsContext.Provider value={{ settings, setSettings, loaded }}>{children}</GameSettingsContext.Provider>
}

export function useGameSettings() {
  const ctx = useContext(GameSettingsContext)
  if (!ctx) throw new Error('useGameSettings must be used within GameSettingsProvider')
  return ctx
}
