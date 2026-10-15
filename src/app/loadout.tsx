import AsyncStorage from '@react-native-async-storage/async-storage'
import { useAutoPaperTheme } from '@rific/auto-paper'
import { IconButton, useVibration } from '@rific/feedback-press'
import { usePopoverHost } from '@tastic/hud'
import { avoidSeatColorClash, Profile } from '@tastic/profile'
import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import PlayerLoadoutPanel from '@/components/PlayerLoadoutPanel'
import SettingsDialog from '@/components/SettingsDialog'
import { DEFAULT_PLAYER_COLOR, PLAYER_LABEL } from '@/constants/game'
import { useProfiles } from '@/hooks/useProfiles'
import { useAppDispatch } from '@/redux/hooks'
import { startMatch } from '@/redux/matchSlice'
import { PlayerId } from '@/types'
import { safeBack } from '@/utils/navigation'

const STEP_BUDGETS = [3, 5, 7] as const
// A guest seat (no linked profile) still keeps its own color across restarts, same as BoxHockey/
// LightCycles - separate from PROFILES_STORAGE_KEY since it's a loadout-only, per-seat convenience,
// not identity data.
const GUEST_COLORS_KEY = 'archeryduel.guestColors'

async function loadGuestColors(): Promise<Partial<Record<PlayerId, string>>> {
  const raw = await AsyncStorage.getItem(GUEST_COLORS_KEY)
  return raw ? JSON.parse(raw) : {}
}

export default function LoadoutScreen() {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const vibe = useVibration()
  const theme = useAutoPaperTheme()
  const host = usePopoverHost()
  const { profiles, lastSelected, loaded: profilesLoaded, selectProfile } = useProfiles()

  const [baseStepBudget, setBaseStepBudget] = useState<(typeof STEP_BUDGETS)[number]>(5)
  const [profileIds, setProfileIds] = useState<Record<PlayerId, string | null>>({ p1: null, p2: null })
  const [colors, setColors] = useState<Record<PlayerId, string>>(DEFAULT_PLAYER_COLOR)
  const [seeded, setSeeded] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  // Seed from each seat's last-used profile once the roster has finished loading (a deleted
  // profile just falls back to no selection), falling back further to a guest seat's own
  // last-picked color when it has no profile linked at all. Only runs once, so it never clobbers a
  // change the player has since made on this screen.
  useEffect(() => {
    if (seeded || !profilesLoaded) return
    let cancelled = false
    loadGuestColors().then((guestColors) => {
      if (cancelled) return
      const next = { ...profileIds }
      const nextColors = { ...colors }
      for (const seat of ['p1', 'p2'] as const) {
        const profile = profiles.find((p) => p.id === lastSelected[seat])
        if (profile) {
          next[seat] = profile.id
          nextColors[seat] = profile.color
        } else if (guestColors[seat]) {
          nextColors[seat] = guestColors[seat]
        }
      }
      setProfileIds(next)
      setColors(nextColors)
      setSeeded(true)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seeded, profilesLoaded])

  function handleProfileSelect(seat: PlayerId, profile: Profile | null) {
    selectProfile(seat, profile?.id ?? null)
    setProfileIds((prev) => ({ ...prev, [seat]: profile?.id ?? null }))
    // A saved profile's own color always wins when it's selected - a simpler rule than tracking
    // whether a color was a manual per-match override vs. profile-driven (see plan decision).
    if (profile) setColors((prev) => ({ ...prev, [seat]: profile.color }))
  }

  function handleColorChange(seat: PlayerId, hex: string) {
    setColors((prev) => ({ ...prev, [seat]: hex }))
    // Only a guest seat's color is a standalone, persisted preference - a profile-linked seat's
    // color lives on the profile itself (edited via the Profiles screen), not here.
    if (profileIds[seat]) return
    loadGuestColors().then((existing) => AsyncStorage.setItem(GUEST_COLORS_KEY, JSON.stringify({ ...existing, [seat]: hex })))
  }

  // Each seat resolves its color on its own (a profile's saved color, a guest's remembered one), so
  // two profiles saved with the same color would give both archers that color: seat 2 steps aside.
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
        <View style={styles.header}>
          <Text style={styles.title}>Duel Setup</Text>
          <IconButton icon='cog' onPress={() => setSettingsOpen(true)} accessibilityLabel='Settings' />
        </View>
        <Text style={styles.hint}>Two archers, a random distance apart. First clean hit wins.</Text>

        <Text style={styles.sectionLabel}>Archers</Text>
        <View style={styles.panelRow}>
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
  container: { alignItems: 'center', gap: 16, padding: 24, paddingBottom: 60 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, width: '100%' },
  hint: { color: 'rgba(255,255,255,0.5)', fontSize: 14, textAlign: 'center' },
  panelRow: { flexDirection: 'row', gap: 24, justifyContent: 'center' },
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
