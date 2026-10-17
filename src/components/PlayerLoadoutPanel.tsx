import { defaultColors } from '@rific/auto-paper'
import { PopoverHost } from '@tastic/hud'
import { Profile, ProfilePicker } from '@tastic/profile'
import { useRouter } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'

interface PlayerLoadoutPanelProps {
  idPrefix: string
  seatLabel: string
  host: PopoverHost
  profiles: Profile[]
  selectedProfileId: string | null
  takenProfileId: string | null
  onProfileSelect: (profile: Profile | null) => void
  color: string
  onColorChange: (hex: string) => void
  takenColor: string
  dark: boolean
}

// One panel per seat: the seat label over ONE button (a chip in the seat's color with the profile's
// tag, the name, a chevron) opening one dropdown, @tastic/profile's ProfilePicker with a
// `colorSection`, the fleet's seat control (Solitaire's player button, 2026-10-17). The dropdown's
// top row is Color, captioned "ArcheryDuel only" while a profile is selected (the pick is kept for
// that profile in this game, see loadout.tsx), opening a page of swatches; under it are Player, the
// profiles and Manage. It used to be the profile dropdown with a separate color swatch beside it.
// Deliberately minimal compared to HexFleet/BoxHockey/LightCycles' equivalents - no AI/faction slot,
// no key-scheme picker, no CPU difficulty - ArcheryDuel is a strictly 2-seat, human-only,
// pass-and-play game with no per-app loadout concept beyond identity and color. Since there are only
// ever 2 seats, `takenId`/`takenValue` (single-id) are sufficient to keep both seats from landing on
// the same profile/color (the other seat's swatch is faded with an X; no `allowSwapTaken`, both seats
// are people), unlike HexFleet's up-to-4-seat case which needs its own manual list filtering on top.
export default function PlayerLoadoutPanel({ idPrefix, seatLabel, host, profiles, selectedProfileId, takenProfileId, onProfileSelect, color, onColorChange, takenColor, dark }: PlayerLoadoutPanelProps) {
  const router = useRouter()
  const selectedProfile = profiles.find((p) => p.id === selectedProfileId) ?? null

  return (
    // Raised while its own dropdown is open, so it paints over the other archer's panel beside it.
    <View style={[styles.panel, host.openId?.startsWith(`${idPrefix}-`) && styles.panelOpen]}>
      <Text style={styles.seatLabel}>{seatLabel}</Text>
      <ProfilePicker
        idPrefix={idPrefix}
        host={host}
        profiles={profiles}
        selectedId={selectedProfileId}
        takenId={takenProfileId}
        color={color}
        dark={dark}
        guestLabel={seatLabel}
        onSelect={onProfileSelect}
        onManage={() => router.push('/profiles')}
        // A guest's color has nowhere else to apply, so a guest gets no caption.
        colorSection={{ value: color, onChange: onColorChange, swatches: defaultColors, takenValue: takenColor, caption: selectedProfile ? 'ArcheryDuel only' : undefined }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  panel: { alignItems: 'center', gap: 8 },
  panelOpen: { zIndex: 100 },
  seatLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '700', letterSpacing: 1 }
})
