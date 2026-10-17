import { useAutoPaperTheme } from '@rific/auto-paper'
import { IconButton, useVibration } from '@rific/feedback-press'
import { PressAwayOverlay, usePopoverHost } from '@tastic/hud'
import { avoidSeatColorClash, Profile, profileSeatColor } from '@tastic/profile'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import PlayerLoadoutPanel from '@/components/PlayerLoadoutPanel'
import SettingsDialog from '@/components/SettingsDialog'
import { DEFAULT_PLAYER_COLOR, PLAYER_LABEL } from '@/constants/game'
import { useProfiles } from '@/hooks/useProfiles'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { startMatch } from '@/redux/matchSlice'
import { seatColorsActions } from '@/redux/seatColorsSlice'
import { PlayerId } from '@/types'
import { safeBack } from '@/utils/navigation'

const STEP_BUDGETS = [3, 5, 7] as const

export default function LoadoutScreen() {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const vibe = useVibration()
  const theme = useAutoPaperTheme()
  const host = usePopoverHost()
  const { profiles, lastSelected, selectProfile } = useProfiles()
  // Each seat's remembered color (see redux/seatColorsSlice.ts): a guest seat's own last color, and
  // each profile's own pick in ArcheryDuel, by profile id, read through @tastic/profile's
  // profileSeatColor. A pick follows the profile, not the seat: it's kept through a switch to another
  // profile and back, a move to the other seat, and a relaunch.
  const lastGuestColor = useAppSelector((state) => state.seatColors.lastGuestColor)
  const profileColors = useAppSelector((state) => state.seatColors.profileColors)

  const profileFor = (id: string | null) => profiles.find((p) => p.id === id) ?? null
  // What a seat shows: its profile's pick (or, without one, the profile's own color), or a guest
  // seat's own last color.
  const seatColorFor = (seat: PlayerId, profile: Profile | null) => (profile ? profileSeatColor(profile, profileColors) : lastGuestColor[seat])

  // Seeded once, on mount, from each seat's last-used profile (a deleted profile just falls back to
  // no selection). Nothing to wait for: _layout.tsx's GatedApp holds every screen until the roster
  // has loaded, and PersistGate until the store (seatColors included) has rehydrated.
  const [baseStepBudget, setBaseStepBudget] = useState<(typeof STEP_BUDGETS)[number]>(5)
  const [profileIds, setProfileIds] = useState<Record<PlayerId, string | null>>(() => ({ p1: profileFor(lastSelected.p1)?.id ?? null, p2: profileFor(lastSelected.p2)?.id ?? null }))
  const [colors, setColors] = useState<Record<PlayerId, string>>(() => ({ p1: seatColorFor('p1', profileFor(lastSelected.p1)), p2: seatColorFor('p2', profileFor(lastSelected.p2)) }))
  const [settingsOpen, setSettingsOpen] = useState(false)

  function handleProfileSelect(seat: PlayerId, profile: Profile | null) {
    selectProfile(seat, profile?.id ?? null)
    setProfileIds((prev) => ({ ...prev, [seat]: profile?.id ?? null }))
    // The seat takes the newly selected profile's pick (or its own color), or, back to no profile,
    // the guest seat's own last color.
    setColors((prev) => ({ ...prev, [seat]: seatColorFor(seat, profile) }))
  }

  function handleColorChange(seat: PlayerId, hex: string) {
    setColors((prev) => ({ ...prev, [seat]: hex }))
    // A profile seat's pick is kept for that profile in this game (the Color row's "ArcheryDuel
    // only"); picking the profile's own color drops it, so the seat follows the profile's color again.
    // A guest seat keeps its own last color.
    const profile = profileFor(profileIds[seat])
    if (profile) dispatch(seatColorsActions.setProfileColor({ profile, color: hex }))
    else dispatch(seatColorsActions.setLastGuestColor({ seat, color: hex }))
  }

  // Each seat resolves its color on its own (a profile's pick or its own color, a guest's remembered
  // one), so two profiles on the same color would give both archers that color: seat 2 steps aside.
  // Display and match only; `colors` itself keeps what each seat picked.
  const seatColors: Record<PlayerId, string> = { p1: colors.p1, p2: avoidSeatColorClash(colors.p1, colors.p2, [DEFAULT_PLAYER_COLOR.p1, DEFAULT_PLAYER_COLOR.p2]) }

  function startDuel() {
    vibe.medium()
    dispatch(startMatch({ baseStepBudget, playerColors: seatColors, playerProfileIds: profileIds }))
    router.push('/game')
  }

  return (
    <View style={styles.root}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
        {/* Closes an open archer dropdown on a press anywhere else (the picker's color page relies on
        a press away to close). The first child, so every real control paints over it. */}
        <PressAwayOverlay active={host.openId !== null} onPress={host.close} />
        <View style={styles.header}>
          <Text style={styles.title}>Duel Setup</Text>
          <IconButton icon='cog' onPress={() => setSettingsOpen(true)} accessibilityLabel='Settings' />
        </View>
        <Text style={styles.hint}>Two archers, a random distance apart. First clean hit wins.</Text>

        <Text style={styles.sectionLabel}>Archers</Text>
        {/* Raised while a dropdown is open, so it paints over the step pills and Start Duel below. */}
        <View style={[styles.panelRow, host.openId !== null && styles.panelRowOpen]}>
          {(['p1', 'p2'] as const).map((seat) => (
            <PlayerLoadoutPanel key={seat} idPrefix={seat} seatLabel={PLAYER_LABEL[seat]} host={host} profiles={profiles} selectedProfileId={profileIds[seat]} takenProfileId={profileIds[seat === 'p1' ? 'p2' : 'p1']} onProfileSelect={(profile) => handleProfileSelect(seat, profile)} color={seatColors[seat]} onColorChange={(hex) => handleColorChange(seat, hex)} takenColor={seatColors[seat === 'p1' ? 'p2' : 'p1']} dark={theme.dark} />
          ))}
        </View>

        <Text style={styles.sectionLabel}>Steps per turn</Text>
        <View style={styles.row}>
          {STEP_BUDGETS.map((budget) => (
            <Pressable
              key={budget}
              style={[styles.pill, baseStepBudget === budget && styles.pillActive]}
              onPress={() => {
                vibe.selection()
                setBaseStepBudget(budget)
              }}
              accessibilityRole='button'
              accessibilityLabel={`${budget} steps per turn`}
              accessibilityState={{ selected: baseStepBudget === budget }}
            >
              <Text style={[styles.pillText, baseStepBudget === budget && styles.pillTextActive]}>{budget}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable style={styles.startButton} onPress={startDuel} accessibilityRole='button' accessibilityLabel='Start duel'>
          <Text style={styles.startButtonText}>Start Duel</Text>
        </Pressable>

        <Pressable onPress={safeBack} style={styles.backBtn} accessibilityRole='button' accessibilityLabel='Back'>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
      </ScrollView>

      <SettingsDialog visible={settingsOpen} onDismiss={() => setSettingsOpen(false)} />
    </View>
  )
}

const styles = StyleSheet.create({
  backBtn: { alignItems: 'center', paddingVertical: 8 },
  backText: { color: 'rgba(255,255,255,0.4)', fontSize: 14 },
  // flexGrow so the press-away overlay covers the whole screen, not just the content's height.
  container: { alignItems: 'center', flexGrow: 1, gap: 16, padding: 24, paddingBottom: 60 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, width: '100%' },
  hint: { color: 'rgba(255,255,255,0.5)', fontSize: 14, textAlign: 'center' },
  panelRow: { flexDirection: 'row', gap: 24, justifyContent: 'center' },
  panelRowOpen: { zIndex: 100 },
  pill: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20, paddingHorizontal: 20, paddingVertical: 10 },
  pillActive: { backgroundColor: '#f5a623' },
  pillText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  pillTextActive: { color: '#1a1a1a' },
  root: { backgroundColor: '#0f0f0f', flex: 1 },
  row: { flexDirection: 'row', gap: 12 },
  scroll: { flex: 1 },
  sectionLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 12, letterSpacing: 1, marginTop: 16, textTransform: 'uppercase' },
  startButton: { backgroundColor: '#f5a623', borderRadius: 14, marginTop: 24, paddingHorizontal: 48, paddingVertical: 18 },
  startButtonText: { color: '#1a1a1a', fontSize: 18, fontWeight: '800' },
  title: { color: '#fff', fontSize: 28, fontWeight: '900' }
})
