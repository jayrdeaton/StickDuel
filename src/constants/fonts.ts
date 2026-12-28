import { Bangers_400Regular } from '@expo-google-fonts/bangers'
import type { TextStyle } from 'react-native'

// The comic-book lettering of the wordmark, the titles and what's called out over a shot. Never small UI.
export const TITLE_FONT = 'Bangers_400Regular'
// It leans right, and Android clips the last letter without the room
export const titleType: TextStyle = { fontFamily: TITLE_FONT, fontWeight: 'normal', letterSpacing: 1, paddingRight: 3 }
export const FONTS = { [TITLE_FONT]: Bangers_400Regular }
