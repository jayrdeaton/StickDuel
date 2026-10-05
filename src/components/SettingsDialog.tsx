import { useToast } from '@rific/toaster'
import { BaseSettingsDialog } from '@tastic/hud'

import { release } from '@/constants/release'
import { useGameSettings } from '@/hooks/useGameSettings'

export interface SettingsDialogProps {
  visible: boolean
  onDismiss: () => void
}

// Thin adapter over @tastic/hud's shared settings shell — sound is hidden since ArcheryDuel has no
// audio system, only haptics, and lockOrientation is omitted since the app is portrait-only with
// nothing to toggle. deferBottomEdgeGestures is the one ArcheryDuel-specific setting (backs
// @tastic/edge-guard).
export default function SettingsDialog({ visible, onDismiss }: SettingsDialogProps) {
  const { settings, setSettings } = useGameSettings()
  const { error } = useToast()

  return <BaseSettingsDialog visible={visible} onDismiss={onDismiss} version={release.otaVersion} hideSound deferBottomEdgeGestures={settings.deferBottomEdgeGestures} onDeferBottomEdgeGestures={(value) => setSettings({ deferBottomEdgeGestures: value })} onUpdateError={(message) => error('Update check failed', message)} />
}
