# CLAUDE.md

This file provides guidance to Claude Code when working in this repository.

# StickDuel

Stick figure duels (Expo SDK 58, Skia) on the fleet's pack shell, `@tastic/shell`: Archery, rebuilt 2026-12-28, and Joust, which Jay had added the same day as the second game. Jay kept it out of DuelTastic: "It's turn based, and a stick figure deathmatch." It was ArcheryDuel until Joust joined it, and Jay picked StickDuel the same day; the folder and older git history still have the old name. It isn't released yet. The game before the rebuild is at git `926c42a`.

**Expo has changed.** Read https://docs.expo.dev/versions/v58.0.0/ before writing any code.

## Commands

```bash
npm run lint           # expo lint .  (always before finishing a task)
npm test               # Jest
npm run typecheck      # tsc
npm run verify         # all three; every build and update script runs it first
npm run doctor         # expo install --fix && expo-doctor
npx expo start --web   # or the stickduel-web entry in .claude/launch.json, port 8081
npm run build:web      # into web-build/stickduel, served at /stickduel
node scripts/generate-icons.mjs    # app icons and splash images, drawn with headless Chrome
node scripts/generate-sounds.mjs   # each game's sounds
```

`BALANCE=1 npx jest cpu` prints how many arrows each CPU level needs to win a round (about 13, 9 and 7, both archers' together, on 2026-12-28). It also prints how often each of Joust's levels beats the one below (about 3.6 to 1, and 3.9 to 1). Rerun it after touching either game's `engine/cpu.ts` or `constants.ts`, or Archery's `pose.ts`.

`ios/` and `android/` are generated (`npx expo prebuild`) and git-ignored. From a shell with no locale, CocoaPods needs `LANG=en_US.UTF-8`.

## Architecture

- `src/pack.ts`: the pack (name, seat colors, fonts, hero) and the store. Everything outside the game (Home, loadout, Settings, Profiles, Stats, toasts, the guide's cards) is the shell's; `src/app/` is thin routes over it. The shell's README documents `PackDefinition` and `GameDefinition`.
- `src/components/HeroTitle.tsx`: Home's title, an archer facing a rider, one from each game.
- `src/games/shared/`: what both games use: `useDuelScreen` (pausing, names, recording a match, the chips and dialogs), `duelStats` (matches, CPU levels, streaks and their achievements; each game adds its own counts), the result card, callouts, scenery and the ragdoll. A game never imports another game.
- `src/games/archery/`: Archery.
  - `engine/`: pure rules. World units, y down, base ground at 0, an archer about 100 tall.
  - `useMatch.ts`: the phases (aim, flight, landed, roundOver, matchOver), the CPU's turn, and what's reported when.
  - `PlayScreen.tsx`: the drag, the keys and everything drawn over the field.
  - `components/Board.tsx`: the Skia picture. **Import `BoardScene`, never `Board`:** on the web Skia can only load after CanvasKit.
  - `components/Stickman.tsx`: the same archer in SVG, for Home, the icon and How to Play, which must not load Skia on the web.

- `src/games/joust/`: Joust.
  - `engine/`: pure rules. `pass.ts` has the charge and what happens as they meet (`clash`), `pose.ts` the horse and rider, `cpu.ts` its plan for a pass and its answer to your lance.
  - `useMatch.ts`: the phases (ready, charge, met, matchOver), one clock for both riders, and the CPU's timers.
  - `view.ts`: each rider's half of the window. Both halves draw the whole field, and become one picture as the riders close.
  - `components/Knight.tsx`: the horse and rider in SVG, as `Stickman.tsx` is for Archery.

### Things that must stay true in both

- **Helpers called on the UI thread need `'worklet'`** (a `useDerivedValue`, a gesture, another worklet). **The web and Jest run without it; iOS and Android crash** (`hits`, 2026-12-28). `shared/__tests__/worklets.test.ts` reads the code for any that are missing. Still play a match natively after touching a board. A gesture never calls a component's callback directly: `useWorkletCallback` and `callWorkletCallback` from `@rific/core`.

### Things that must stay true in Joust

- **Both riders can always see each other,** from the start of the charge. Reading their shield and lance is the game, so a shield is never drawn in its rider's color.
- **A shield moves freely; a lance comes down once a pass.** On its way, a lance hits nothing and a shield stops nothing (`LANCE_S`, `SHIELD_S`).
- **A strike at the last moment can't be seen and blocked in time,** and it's stronger, but too late is no strike at all. A test holds `LANCE_S` under a person's reaction and a shield's move.
- **A tap counts when the finger comes down,** judged by the charge's clock, not by when a frame drew it.
- **The pad's buttons are gestures, not Pressables:** React Native lets one Pressable be pressed at a time, and two people press together.

### Things that must stay true in Archery

- **The archers are many screens apart, and neither sees the other while aiming** (2000 to 3800 units; a phone shows about 300). Finding the range by trial and error is the game (Jay, 2026-12-28: "so far you wouldnt be able to see both unless you zoom way out"). The camera stays with the shooter, follows the arrow (`onArrow` in `camera.ts`), then pans to the other archer. Never add anything that shows the distance.
- **The wind holds for the whole round** (Jay, same day), even a gale, and **aim snaps to whole degrees and whole percents** (`aimFrom`), so the same numbers make the same shot, until an arm hit weakens the bow.
- **The CPU finds its range too:** each arrow misses by at least a set share, less every turn, so its first is never lucky.
- **One skeleton.** `engine/pose.ts` is both what's drawn and what's hit. The old game drew archers 4.6 times their hit area; an engine test now walks every drawn limb.
- **The engine decides a shot when it's loosed** (`shoot`), and the screen plays it out. Nothing about the result depends on frame rate.
- **An archer always has a shot,** whatever the arena, wind, distance or arm injury. That limits `ARM_POWER`, `EDGE_X`, `WIND_MAX` and the arenas' heights, and a test covers it.
- **A pull is in screen points,** so it feels the same however far the camera is zoomed out.
- **The CPU's steps are held in `cpuMoved`,** not put in the match, since changing the duel would restart the effect that plans its turn.

### Saved data

One root blob, `stickduel:root`: the shell's slices plus `archerySettings`, `archeryControls`, `archeryAchievements` and `archeryGuide`, and the same four for `joust`. `src/__tests__/store.test.ts` pins the exact keys. **Never rename one once the app ships.** Bump `GUIDE_VERSION` only when the How to Play cards would teach something wrong.

## Decisions

- The full "pass the phone" screen is gone: nothing in the game is hidden from the other player, so the turn shows as a banner in the player's color.
- The aim guide shows only how the arrow leaves (Off, Short, Long), never the landing. Your last shot stays as a dashed line to range from.
- Whoever lost the last round shoots first in the next.
- **Not on the websites yet** (Jay, 2026-12-28). GitHub is fine, but don't add it to Games-Web, his other sites or the profile README, and don't push a version tag (it deploys the web build), until he says so.
- iOS and Android ids are `com.infinitetoken.StickDuel` and `com.infinitetoken.stickduel`, as in the rest of the fleet.

## CI

`.github/workflows/ci.yml` runs `npm run verify` through the shared workflow. `deploy.yml` deploys the web build to Vercel on a version tag, with three repo secrets (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`).

- **EAS:** `@jayrdeaton/StickDuel`; `app.json` has its project id and updates URL. The update channels are `eas.json`'s profiles.
- **Vercel:** the `stickduel` project on the Infinite Token team. Git pushes never deploy (`vercel.json`), only tags.
- **The first release is a plain `v1.0.0` tag,** since `package.json` and `app.json` already say 1.0.0 and a bump would skip it.
