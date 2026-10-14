import 'react-native-reanimated'

import { Provider as AutoPaperProvider } from '@rific/auto-paper'
import { FeedbackPressProvider } from '@rific/feedback-press'
import { Toaster, ToastProvider, useToast } from '@rific/toaster'
import { useEdgeGestureGuard } from '@tastic/edge-guard'
import { UpdateDialog } from '@tastic/hud'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { ReactNode } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import * as RNPaper from 'react-native-paper'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Provider as ReduxProvider } from 'react-redux'

import { GameSettingsProvider, useGameSettings } from '@/hooks/useGameSettings'
import { GameStatsProvider } from '@/hooks/useGameStats'
import { ProfilesProvider, useProfiles } from '@/hooks/useProfiles'
import { store } from '@/redux/store'
import { Gate, markReady } from '@/utils/splashGate'

SplashScreen.preventAutoHideAsync().catch(() => {})

const AMBER = '#f5a623'

// Sits below GameSettingsProvider/ProfilesProvider (needs their hooks) and above everything that
// reads them - index.tsx/loadout.tsx read settings/profiles immediately on mount, so without this
// they'd briefly render on defaults/an empty roster before popping to the real persisted values a
// moment after the splash lifts.
function GatedApp({ children }: { children: ReactNode }) {
  const { loaded: settingsLoaded, settings } = useGameSettings()
  const { loaded: profilesLoaded } = useProfiles()
  useEdgeGestureGuard(settings.deferBottomEdgeGestures)

  return (
    <Gate gate='settings' ready={settingsLoaded}>
      <Gate gate='profiles' ready={profilesLoaded}>
        {children}
      </Gate>
    </Gate>
  )
}

// Manual-only update surface: this app deliberately never auto-prompts on foreground (autoPrompt
// false), only via BaseSettingsDialog's own "Check for Updates" button (see SettingsDialog.tsx) -
// UpdateDialog still needs mounting once so its internal useUpdater() instance stays live for that
// manual flow, matching the bare useUpdater({ autoPrompt: false }) call this replaces. Routes
// errors through the same toast the settings dialog's own manual check uses instead of an Alert.
function UpdaterHost() {
  const { error } = useToast()
  return <UpdateDialog autoPrompt={false} onError={(message) => error('Update check failed', message)} />
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ReduxProvider store={store}>
          <AutoPaperProvider initialValue={{ color: AMBER, appearance: 'dark' }} onReady={() => markReady('theme')}>
            <FeedbackPressProvider initialValue={{ vibrate: true }} paper={RNPaper}>
              <GameSettingsProvider>
                <ProfilesProvider>
                  <GameStatsProvider>
                    <GatedApp>
                      <ToastProvider>
                        <Stack screenOptions={{ headerShown: false }} />
                        <Toaster position='top' duration={3500} limit={2} />
                        <UpdaterHost />
                      </ToastProvider>
                    </GatedApp>
                  </GameStatsProvider>
                </ProfilesProvider>
              </GameSettingsProvider>
            </FeedbackPressProvider>
          </AutoPaperProvider>
        </ReduxProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
