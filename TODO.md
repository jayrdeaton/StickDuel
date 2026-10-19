# TODO

## Before the web build moves to games.infinitetoken.com

Added 2026-10-19. Every Tastic game on games.infinitetoken.com is served from that one origin at `/<slug>/`, so they all share one localStorage (it's how `@tastic/profile`'s roster is shared on the web), and a key two games both write is each other's data. Snake, Solitaire, LightCycles and Hangman are already set up; BoxHockey, AirHockey and Pong were being updated on 2026-10-19.

- **Namespace its storage.** `src/redux/store.ts`'s `persistConfig` has no `keyPrefix`, so the root blob is redux-persist's default `persist:root`, the key every game used to write. Add `keyPrefix: 'archeryduel:'`, as Snake has `'snake:'`, and update `src/__tests__/redux/seatColorsSlice.test.ts`, which reads `persist:${persistConfig.key}`. The keys it writes directly (`archeryduel.settings`, `archeryduel.profiles`, `archeryduel.lastSelectedProfiles`) already carry the game's name.
- **The `/<slug>/` web build:** `app.config.ts`, `build:web` and `vercel.json` as in Snake (Snake's CLAUDE.md, "Web on games.infinitetoken.com"; Games-Web's CLAUDE.md, "How the games are served"), then its Games-Web entry with `slug` and `origin`.
