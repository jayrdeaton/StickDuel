import { defaultColors } from '@rific/auto-paper'
import { InlineColorPicker, PopoverHost } from '@tastic/hud'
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

// One panel per seat: a profile switcher (tap to link a saved @tastic/profile or create one) and a
// color picker, side by side. Deliberately minimal compared to HexFleet/BoxHockey/LightCycles'
// equivalents - no AI/faction slot, no key-scheme picker, no CPU difficulty - ArcheryDuel is a
// strictly 2-seat, human-only, pass-and-play game with no per-app loadout concept beyond identity
// and color. Since there are only ever 2 seats, `takenId`/`takenValue` (single-id) are sufficient to
// keep both seats from landing on the same profile/color, unlike HexFleet's up-to-4-seat case which
// needs its own manual list filtering on top.
export default function PlayerLoadoutPanel({ idPrefix, seatLabel, host, profiles, selectedProfileId, takenProfileId, onProfileSelect, color, onColorChange, takenColor, dark }: PlayerLoadoutPanelProps) {
  const router = useRouter()
  const selectedProfile = profiles.find((p) => p.id === selectedProfileId) ?? null

  return (
    <View style={styles.panel}>
      <Text style={styles.seatLabel}>{seatLabel}</Text>
      <View style={styles.pickerRow}>
        <ProfilePicker idPrefix={idPrefix} host={host} profiles={profiles} selectedId={selectedProfileId} takenId={takenProfileId} color={color} dark={dark} guestLabel={seatLabel} onSelect={onProfileSelect} onManage={() => router.push('/profiles')} />
        <InlineColorPicker id={`${idPrefix}-color`} host={host} value={color} onChange={onColorChange} swatches={defaultColors} takenValue={takenColor} dark={dark} tag={selectedProfile?.tag} icon='bow-arrow' />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  panel: { alignItems: 'center', gap: 8 },
  pickerRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  seatLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '700', letterSpacing: 1 }
})
