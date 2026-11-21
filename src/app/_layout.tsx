import 'react-native-reanimated'

import { Provider as AutoPaperProvider, themeActions, type ThemeSettings, useAutoPaperTheme, useThemeBridgeProps } from '@rific/auto-paper'
import { keepAwakeActions, KeepAwakeProvider, type KeepAwakeSettings } from '@rific/core'
import { FeedbackPressProvider, hapticActions, type HapticSettings, soundActions, type SoundSettings, useFeedbackBridgeProps } from '@rific/feedback-press'
import { Toaster, ToastProvider, useToast } from '@rific/toaster'
import { setReloadSplash } from '@rific/updater'
import { useEdgeGestureGuard } from '@tastic/edge-guard'
import { UpdateDialog } from '@tastic/hud'
import Constants from 'expo-constants'
import * as ExpoKeepAwake from 'expo-keep-awake'
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router'
import Head from 'expo-router/head'
import * as SplashScreen from 'expo-splash-screen'
import { ReactNode, useCallback, useMemo } from 'react'
import { Platform } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import * as RNPaper from 'react-native-paper'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Provider as ReduxProvider, shallowEqual, useDispatch, useSelector } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'

import { GameSettingsProvider, useGameSettings } from '@/hooks/useGameSettings'
import { GameStatsProvider } from '@/hooks/useGameStats'
import { ProfilesProvider, useProfiles } from '@/hooks/useProfiles'
import { persistor, type RootState, store } from '@/redux/store'
import { Gate, markReady } from '@/utils/splashGate'

SplashScreen.preventAutoHideAsync().catch(() => {})
// An OTA update restarts the app behind its splash (app.json's splash image), not expo-updates' white loading
// screen. @rific/updater takes the colors from app.json itself.
setReloadSplash({ image: require('../../assets/images/splash-icon.png') })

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

// auto-paper's Provider, bridged to the store's `theme` slice the same way the fleet's other games do
// it (see Solitaire's components/ThemeBridge.tsx): settings come from Redux (already rehydrated under
// PersistGate) and every change auto-paper makes (the Settings dialog's Appearance picker) is
// dispatched back, so it survives a relaunch. The 'theme' splash gate opens once auto-paper reports
// it has painted.
function ThemeBridge({ children }: { children: ReactNode }) {
  const settings = useSelector((state: RootState) => state.theme, shallowEqual)
  const dispatch = useDispatch()
  const onChange = useCallback((next: ThemeSettings) => dispatch(themeActions.initialize(next)), [dispatch])
  const onReady = useCallback(() => markReady('theme'), [])
  const bridgeProps = useThemeBridgeProps({ initialValue: settings, onChange, onReady })
  return <AutoPaperProvider {...bridgeProps}>{children}</AutoPaperProvider>
}

// Redux-backed haptic/sound settings, dispatching through @rific/feedback-press's own
// hapticActions/soundActions - same shape as every other game's FeedbackBridge (see LightCycles'
// components/Providers.tsx), so the Settings dialog's Vibrate toggle survives a relaunch. No `sound`
// sources: Sound is hidden here (hideSound on BaseSettingsDialog), so there's nothing to play.
function FeedbackBridge({ children }: { children: ReactNode }) {
  const haptic = useSelector((state: RootState) => state.haptic)
  const sound = useSelector((state: RootState) => state.sound)
  const dispatch = useDispatch()
  const onChange = useCallback((next: HapticSettings) => dispatch(hapticActions.initialize(next)), [dispatch])
  const onSoundChange = useCallback((next: SoundSettings) => dispatch(soundActions.initialize(next)), [dispatch])

  const bridgeProps = useFeedbackBridgeProps({ initialValue: haptic, onChange, soundInitialValue: sound, onSoundChange })

  return (
    <FeedbackPressProvider {...bridgeProps} paper={RNPaper}>
      {children}
    </FeedbackPressProvider>
  )
}

// @rific/core's Keep Awake setting (Settings dialog), persisted as the store's `keepAwake` slice the
// same way FeedbackBridge persists haptics and sound. Handing it expo-keep-awake is what turns the
// feature on: /game's useKeepAwake('game') and hud's Keep Awake row both read the module from here.
function KeepAwakeBridge({ children }: { children: ReactNode }) {
  const keepAwake = useSelector((state: RootState) => state.keepAwake)
  const dispatch = useDispatch()
  const onChange = useCallback((settings: KeepAwakeSettings) => dispatch(keepAwakeActions.initialize(settings)), [dispatch])
  return (
    <KeepAwakeProvider expoKeepAwake={ExpoKeepAwake} initialValue={keepAwake} onChange={onChange}>
      {children}
    </KeepAwakeProvider>
  )
}

// expo-router hands React Navigation no theme, so it used DefaultTheme, and native-stack paints that
// theme's background (a light grey) on the layer around every screen: on iOS it showed in a sliding
// screen's rounded corners on every push and pop. So the stack gets a navigation theme in the app's own
// mode, with the app's own background. Built as the stack renders, never at import, where a test may
// stand in for expo-router without its themes. Inside ThemeBridge, for the live theme.
function AppStack() {
  const { colors, dark } = useAutoPaperTheme()
  const navigationTheme = useMemo(() => {
    const base = dark ? DarkTheme : DefaultTheme
    return { ...base, colors: { ...base.colors, background: colors.background } }
  }, [dark, colors.background])
  return (
    <NavigationThemeProvider value={navigationTheme}>
      <Stack screenOptions={{ headerShown: false }} />
    </NavigationThemeProvider>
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
      {/* The web tab title, ahead of every gate so the static export's HTML has it too. Web only: on iOS, expo-router's Head is Handoff/Spotlight metadata that needs the plugin's `origin`, and without one a production build shows a system alert on every route change */}
      {Platform.OS === 'web' && (
        <Head>
          <title>{Constants.expoConfig?.name}</title>
        </Head>
      )}
      <SafeAreaProvider>
        <ReduxProvider store={store}>
          {/* Holds rendering until the store has rehydrated, so ThemeBridge/FeedbackBridge's first render
          already carries the saved Appearance and Vibrate settings */}
          <PersistGate persistor={persistor}>
            <ThemeBridge>
              <FeedbackBridge>
                <KeepAwakeBridge>
                  <GameSettingsProvider>
                    <ProfilesProvider>
                      <GameStatsProvider>
                        <GatedApp>
                          <ToastProvider>
                            <AppStack />
                            <Toaster position='top' duration={3500} limit={1} />
                            <UpdaterHost />
                          </ToastProvider>
                        </GatedApp>
                      </GameStatsProvider>
                    </ProfilesProvider>
                  </GameSettingsProvider>
                </KeepAwakeBridge>
              </FeedbackBridge>
            </ThemeBridge>
          </PersistGate>
        </ReduxProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
