import { defaultColors, useAutoPaperTheme } from '@rific/auto-paper'
import { IconButton } from '@rific/feedback-press'
import { ProfilesManager, ProfilesManagerHandle } from '@tastic/profile'
import { useRef } from 'react'
import { StyleSheet, View } from 'react-native'

import { useGameStats } from '@/hooks/useGameStats'
import { useProfiles } from '@/hooks/useProfiles'
import { safeBack } from '@/utils/navigation'

// A real routed screen, reached from the loadout's per-seat "Manage" option. expo-router's web
// renderer keeps a popped screen mounted-but-hidden instead of unmounting it, so ProfilesManager's
// own unmount-flush fallback never fires here on back - this ref + explicit commitPendingEdit()
// call is the documented escape hatch (mirrors BoxHockey/HexFleet's identically-shaped screen).
export default function ProfilesScreen() {
  const { dark } = useAutoPaperTheme()
  const bg = dark ? '#000000' : '#FFFFFF'
  const fg = dark ? '#FFFFFF' : '#000000'
  const { profiles, createProfile, updateProfile, deleteProfile } = useProfiles()
  const { removeProfileStats } = useGameStats()
  const managerRef = useRef<ProfilesManagerHandle>(null)

  const handleBack = () => {
    managerRef.current?.commitPendingEdit()
    safeBack()
  }

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <ProfilesManager
        ref={managerRef}
        profiles={profiles}
        defaultColor={defaultColors[0].value}
        onCreate={(input) => createProfile(input)}
        onSave={(id, patch) => updateProfile(id, patch)}
        onDelete={(id) => {
          deleteProfile(id)
          removeProfileStats(id)
        }}
        headerLeft={<IconButton icon='arrow-left' iconColor={fg} size={24} onPress={handleBack} accessibilityLabel='Back' />}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 }
})
