# CLAUDE.md

This file provides guidance to Claude Code when working in this repository.

# ArcheryDuel

A turn-based stickman archery duel (Expo SDK 58, Skia), rebuilt 2026-12-28 as an app of one game on the fleet's pack shell, `@tastic/shell`. Jay kept it out of DuelTastic: "It's turn based, and a stick figure deathmatch." It isn't released yet. The game before the rebuild is at git `926c42a`.

**Expo has changed.** Read https://docs.expo.dev/versions/v58.0.0/ before writing any code.

## Commands

```bash
npm run lint           # expo lint .  (always before finishing a task)
npm test               # Jest
npm run typecheck      # tsc
npm run verify         # all three; every build and update script runs it first
npm run doctor         # expo install --fix && expo-doctor
npx expo start --web   # or the archeryduel-web entry in .claude/launch.json, port 8081
npm run build:web      # into web-build/archeryduel, served at /archeryduel
node scripts/generate-icons.mjs    # app icons and splash images, drawn with headless Chrome
node scripts/generate-sounds.mjs   # the bow, arrow and hit sounds
```

`BALANCE=1 npx jest cpu` prints how many arrows each CPU level needs to win a round (about 13, 9 and 7, both archers' together, on 2026-12-28). Rerun it after touching `engine/cpu.ts`, `constants.ts` or `pose.ts`.

`ios/` and `android/` are generated (`npx expo prebuild`) and git-ignored. From a shell with no locale, CocoaPods needs `LANG=en_US.UTF-8`.

## Architecture

- `src/pack.ts`: the pack (name, seat colors, fonts, hero) and the store. Everything outside the game (Home, loadout, Settings, Profiles, Stats, toasts, the guide's cards) is the shell's; `src/app/` is thin routes over it. The shell's README documents `PackDefinition` and `GameDefinition`.
- `src/games/archery/`: the whole game, so another game could join it, or it could move to another pack.
  - `engine/`: pure rules. World units, y down, base ground at 0, an archer about 100 tall.
  - `useMatch.ts`: the phases (aim, flight, landed, roundOver, matchOver), the CPU's turn, and what's reported when.
  - `PlayScreen.tsx`: the drag, the keys and everything drawn over the field.
  - `components/Board.tsx`: the Skia picture. **Import `BoardScene`, never `Board`:** on the web Skia can only load after CanvasKit.
  - `components/Stickman.tsx`: the same archer in SVG, for Home, the icon and How to Play, which must not load Skia on the web.

### Things that must stay true

- **The archers are many screens apart, and neither sees the other while aiming** (2000 to 3800 units; a phone shows about 300). Finding the range by trial and error is the game (Jay, 2026-12-28: "so far you wouldnt be able to see both unless you zoom way out"). The camera stays with the shooter, follows the arrow (`onArrow` in `camera.ts`), then pans to the other archer. Never add anything that shows the distance.
- **The wind holds for the whole round** (Jay, same day), even a gale, and **aim snaps to whole degrees and whole percents** (`aimFrom`), so the same numbers make the same shot, until an arm hit weakens the bow.
- **The CPU finds its range too:** each arrow misses by at least a set share, less every turn, so its first is never lucky.
- **One skeleton.** `engine/pose.ts` is both what's drawn and what's hit. The old game drew archers 4.6 times their hit area; an engine test now walks every drawn limb.
- **The engine decides a shot when it's loosed** (`shoot`), and the screen plays it out. Nothing about the result depends on frame rate.
- **An archer always has a shot,** whatever the arena, wind, distance or arm injury. That limits `ARM_POWER`, `EDGE_X`, `WIND_MAX` and the arenas' heights, and a test covers it.
- **A pull is in screen points,** so it feels the same however far the camera is zoomed out.
- Engine helpers called in a `useDerivedValue` or a gesture need `'worklet'`. **Neither the web nor Jest notices when it's missing; iOS and Android crash** (`hits`, 2026-12-28), so play a whole round natively after touching `Board` or `ArcherFigure`. A gesture never calls a component's callback directly: `useWorkletCallback` and `callWorkletCallback` from `@rific/core`.
- **The CPU's steps are held in `cpuMoved`,** not put in the match, since changing the duel would restart the effect that plans its turn.

### Saved data

One root blob, `archeryduel:root`: the shell's slices plus `archerySettings`, `archeryControls`, `archeryAchievements` and `archeryGuide`. `src/__tests__/store.test.ts` pins the exact keys. **Never rename one once the app ships.** Bump `GUIDE_VERSION` only when the How to Play cards would teach something wrong.

## Decisions

- The full "pass the phone" screen is gone: nothing in the game is hidden from the other player, so the turn shows as a banner in the player's color.
- The aim guide shows only how the arrow leaves (Off, Short, Long), never the landing. Your last shot stays as a dashed line to range from.
- Whoever lost the last round shoots first in the next.
- iOS and Android ids are `com.infinitetoken.ArcheryDuel` and `com.infinitetoken.archeryduel`, as in the rest of the fleet (they were `com.jayrdeaton.ArcheryDuel`).

## CI

`.github/workflows/ci.yml` runs `npm run verify` through the shared workflow. `deploy.yml` deploys the web build to Vercel on a version tag.
