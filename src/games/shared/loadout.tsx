import type { MenuOption } from '@tastic/hud'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

// What every duel's setup shares
export const TARGETS: MenuOption<number>[] = [
  { value: 1, label: '1 Round', description: 'Sudden death', icon: 'numeric-1-circle-outline' },
  { value: 2, label: 'First to 2', icon: 'numeric-2-circle-outline' },
  { value: 3, label: 'First to 3', icon: 'numeric-3-circle-outline' },
  { value: 5, label: 'First to 5', icon: 'numeric-5-circle-outline' }
]
export const LEVELS: MenuOption<string>[] = [
  { value: 'easy', label: 'Easy', icon: 'emoticon-happy-outline' },
  { value: 'normal', label: 'Medium', icon: 'emoticon-neutral-outline' },
  { value: 'hard', label: 'Hard', icon: 'emoticon-devil-outline' }
]

export const pick = <T extends string | number>(options: MenuOption<T>[]): T => options[Math.floor(Math.random() * options.length)].value

/** Holds a game's options, over the seats after it while one of their menus is open */
export function OptionsBox({ open, children }: { open: boolean; children: ReactNode }) {
  return <View style={[styles.container, open && styles.open]}>{children}</View>
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 4 },
  open: { zIndex: 100 }
})
