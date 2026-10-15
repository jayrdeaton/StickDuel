# CLAUDE.md

This file provides guidance to Claude Code when working in this repository.

# ArcheryDuel

A turn-based, pass-and-play stickman archery duel with drag-to-aim physics (Expo/React Native, Skia-rendered). Part of the `@rific`/`@tastic`/InfiniteToken app ecosystem - depends on `@rific/auto-paper`, `@rific/feedback-press`, `@rific/splash-gate`, `@rific/toaster`, `@rific/updater`, `@tastic/core`, `@tastic/hud`, `@tastic/input`, `@tastic/physics`.

**Expo has changed.** Read the exact versioned docs at https://docs.expo.dev/versions/v57.0.0/ before writing any code - don't rely on general Expo knowledge, this app is on SDK 57 specifically.

## Commands

```bash
npm run lint          # expo lint .
npm run fix            # expo lint . --fix
npm test               # Jest (2 suites, 13 tests)
npm run test:watch     # Jest --watchAll
npm run typecheck      # tsc
npm run verify         # lint + test + typecheck
npm run doctor         # expo install --fix && expo-doctor
npm start              # Expo dev server
npm run client          # Expo dev server (dev client build)
```

Always run `npm run lint` before finishing any task. This is an app (`"private": true`, no publish scripts) - `verify` doesn't include a build step.

`build:development`/`build:preview`/`build:production`/`build:web`, and `update` (which `update:development`/`update:preview`/`update:production` all delegate to via `npm run update -- --branch ...`), are each gated behind `verify` by prefixing `npm run verify && ` directly onto the script's own definition. Not redundant with CI: `npm-ci.yml` only runs after a push, and EAS builds/OTA updates aren't triggered through a GitHub Action at all - this local gate is the only checkpoint that exists for those paths. See Swirlio's CLAUDE.md for the full reasoning (inline chaining, not a separate `pre<script>` hook, since these are scripts we author ourselves, not builtin npm commands).

## Tooling

Onboarded onto the shared `@infinitetoken` config packages (`eslint-config`, `jest-config`, `tsconfig`) - previously hand-rolled its own `eslint-config-expo`-based config, `jest-expo`-preset-direct config, and `expo/tsconfig.base`-extending tsconfig, the same pattern documented in BoxHockey's/AirHockey's CLAUDE.md.

`npx expo install --fix` + `npm update` were run as part of this pass - `expo install --fix` genuinely found staleness (`expo`, `expo-constants`, `expo-haptics`, `expo-linking`, `expo-router`, `expo-updates`, `react-native`, `eslint-config-expo`, `jest-expo` were all a patch or two behind) - confirmed clean afterward: `npx expo install --check` reports up to date, `npm outdated` shows `Current === Wanted` for every dependency (remaining `Latest` values are all major bumps outside declared ranges).

A follow-up verification pass re-ran the same two commands and caught one more real drift: `react-native-svg` had moved to `15.15.5` (one patch ahead of SDK 57's expected `15.15.4`) - `expo install --fix` pinned it back down to the exact expected version. `npx expo install --check` and `npm outdated` both confirmed clean again afterward.

- `eslint.config.cjs` - `@infinitetoken/eslint-config/expo`, no local override - the old hand-rolled config was the same standard boilerplate every other app had
- `tsconfig.json` - `extends: "@infinitetoken/tsconfig/expo"`, keeps only the path-valued local bits (`paths`, `include`) - no `.claude/worktrees/` directory exists here, so the old `exclude` entry was dropped entirely
- `jest.config.cjs` - `@infinitetoken/jest-config/expo`, no options at all - `jest.setup.cjs` and `roots` are both auto-detected/defaulted, and the old config's hand-written `moduleNameMapper`/`transformIgnorePatterns` are gone too

**No `@shopify/react-native-skia` `paths` redirect was needed here, unlike BoxHockey/AirHockey/LightCycles/Swirlio - checked directly, not assumed.** This app's web Skia loader (`src/components/SkiaGate.web.tsx`) imports `@shopify/react-native-skia/lib/module/web` - the package's already-**compiled** output - not the raw `.../src/web` path those other apps hit. A bare `@shopify/react-native-skia` import does exist in `ArenaCanvas.tsx`/`RecapCanvas.tsx`, which is the specifier that resolves through `customConditions: ["react-native"]` to the package's raw, untranspiled `src/index.ts` (the same mechanism that broke elsewhere) - but this installed version (`2.11.1`) evidently no longer carries the unused-`React`-import bug those apps' `tsconfig.json` comments describe: `npm run typecheck` ran clean with zero Skia-related errors on the very first attempt, with no redirect in place. Confirmed by actually running typecheck rather than pattern-matching the other apps' fix forward.

**`jest.config.ts` became `jest.config.cjs`, `tsconfig.json`'s `types` array was removed, and `prettier.config.js` was deleted in favor of `"prettier": "@infinitetoken/eslint-config/prettier"` in `package.json`** - all for the same reasons documented in BoxHockey's/Swirlio's CLAUDE.md; nothing app-specific here.

**`metro.config.js` was kept, not deleted - it has real, load-bearing custom resolver logic**, unlike the simpler apps' inert `expo customize` boilerplate: `config.resolver.assetExts.push('wasm')`, needed for Skia's web CanvasKit bundle. Always check a `metro.config.js`'s actual content before assuming it's boilerplate - see Utility's CLAUDE.md for the same finding on a different app.

**Native/Expo module mocks moved from inline `jest.mock()` calls in `jest.setup.ts` into individual `src/__mocks__/*.ts` files** - `react-native-reanimated`, `react-native-worklets`, `@expo/vector-icons`, `expo-splash-screen`, `react-native-gesture-handler`, `react-native-safe-area-context`, `expo-router` (7 files, same set as AirHockey/BoxHockey - this app's pre-migration `jest.setup.ts` had the same shared-boilerplate-origin mock factories, ported verbatim). `jest.setup.cjs` now holds only genuine setup-file content (the `IS_REACT_ACT_ENVIRONMENT` flag and `unhandledRejection`/`uncaughtException` handlers; the RAF/cancelAnimationFrame polyfills and no-factory `NativeAnimatedHelper` automock also carried over at the time were removed on 2026-10-02 as no-ops, see Testing) and is auto-detected by `@infinitetoken/jest-config/expo`. The `react-native-reanimated` mock's original file-level `/* eslint-disable @typescript-eslint/no-require-imports */` was dropped when extracted - the shared eslint preset doesn't flag `require()` in a `__mocks__/` file, confirmed by the directive coming back as unused lint output. None of the mocks are exercised yet by the current test suites (both are pure-logic engine tests) - same situation as AirHockey; follow this convention from the start when a component-rendering test is added, don't reach for inline `jest.mock()` in `jest.setup.cjs`.

**Migrating onto `@infinitetoken/eslint-config/expo` surfaced one genuinely new lint ERROR: `react-hooks/static-components` in `src/components/SkiaGate.tsx`.** The React Compiler ESLint rule flags a JSX tag whose value is produced by *any* call expression reachable in the same function - including `useMemo(() => lazy(getComponent), [getComponent])` - regardless of whether the memoization is real, because its static analysis just traces call-expression provenance, not caching semantics. Fixed by splitting the component: `SkiaGate` still computes `const Component = useMemo(() => lazy(getComponent), ...)`, but now hands `Component` down as a plain prop to a new, module-scope `LazyComponent` that renders `<Component {...componentProps} />` - the actual JSX tag inside `LazyComponent` is a destructured parameter, not a call-expression result, so the rule's per-function taint tracking finds nothing to flag. This also fixed a real, previously-invisible bug: both call sites (`src/app/game.tsx`, `src/app/recap.tsx`) were passing `getComponent={() => import(...)}` as a fresh inline arrow function on every render, which silently defeated `SkiaGate`'s own `useMemo` (a new function reference every render invalidates the memo dependency immediately) - recreating the lazy component on every single render. Both call sites now hoist `getComponent` to a module-level constant (`getArenaCanvas`/`getRecapCanvas`), making it referentially stable so the memoization is now actually effective, not just structurally present.

**Migrating onto `@infinitetoken/tsconfig/expo` turned on `noUnusedLocals` for the first time**, surfacing 12 dead `React` default imports (leftover from before the `react-jsx` transform made them unnecessary) across `src/app/_layout.tsx`, `src/app/game.tsx`, `src/app/index.tsx`, `src/app/recap.tsx`, `src/app/setup.tsx`, `src/components/ArenaCanvas.tsx`, `src/components/MoveControls.tsx`, `src/components/RecapCanvas.tsx`, `src/components/StatusIcons.tsx`, `src/components/StepBudgetIndicator.tsx`, `src/components/StickFigure.tsx`, `src/components/TurnBanner.tsx` - removed (either the whole `import React from 'react'` line, or just the `React, ` default-specifier prefix where named imports were also present), same pattern as Swirlio's/Solitaire's own cleanup. No `noImplicitReturns` findings - every early-return function in this app (Redux reducers, `useEffect` callbacks) either returns a value on every path or returns nothing (`undefined`) on every path; none mix the two.

**The original `"ci"` script bundled `build:web` into its own definition** (`"npm run lint && npm test && npm run typecheck && npm run build:web"`) - different from every other app in the fleet, whose `ci`/`verify` is just the three checks, with `build:web` gated separately behind `verify`. Renaming `ci` to `verify` as-is would have made `build:web` circular (`verify` calling `build:web` calling `verify`...). Converged onto the fleet-standard shape instead: `verify` is now the plain three-step check, and `build:web` is gated behind it the normal way (`"npm run verify && expo export -p web"`), matching Swirlio/LightCycles.

`@infinitetoken/eslint-config` (`^0.2.0`), `@infinitetoken/jest-config` (`^0.2.3`), and `@infinitetoken/tsconfig` (`^0.4.1`) are all on real published versions - never yalc-linked for this app.

## Testing

- Framework: Jest (`@infinitetoken/jest-config/expo`, `jest-expo` preset)
- Tests live in `src/__tests__/engine/` - both current suites are pure-logic engine tests (`archery.test.ts`, `hitZones.test.ts`), no component-rendering tests yet
- Native/Expo module mocks live in `src/__mocks__/`, one file per module, picked up automatically (no `jest.mock()` call needed) - see Tooling above. None are exercised yet; follow this convention from the start when a component-rendering test is added.
- `jest.setup.cjs` holds only genuine setup-file concerns: process-level error handlers, the `IS_REACT_ACT_ENVIRONMENT` flag, and the `@shopify/react-native-skia/lib/module/web` subpath mock. The RAF polyfills and no-factory `NativeAnimatedHelper` automock it used to carry were removed on 2026-10-02 as no-ops: `@react-native/jest-preset`'s own setup (pulled in by `jest-expo`, and run before this file) already defines `requestAnimationFrame`/`cancelAnimationFrame`, so the `typeof ... === 'undefined'` guards never fired, and `react-native/Libraries/Animated/NativeAnimatedHelper` doesn't exist in RN 0.86 (it moved to `src/private/animated/`), so that `jest.mock()` call always threw into a bare `catch` and never applied

## Architecture

```
src/
  app/          - expo-router routes (menu, setup, game, recap)
  components/   - UI components (arena/recap Skia canvases, stick figure, HUD, controls, Skia web gate)
  constants/    - static config (match defaults, archer dimensions), release/storage keys
  engine/       - pure game logic: shot resolution, hit zones, match setup, trajectory
  redux/        - Redux Toolkit store, match slice, typed hooks
  types/        - shared TypeScript types
  utils/        - splash-gate wiring
  __tests__/    - test suites (mirrors engine/)
  __mocks__/    - manual Jest mocks for native/Expo modules
```

### Persistence

Two mechanisms, split by what they hold:

- **Redux + redux-persist** for the theme and feedback-press settings: `theme` (`createThemeReducer`, seeded with the app's dark cold-boot theme), `haptic` (`hapticReducer`) and `sound` (`appSoundReducer`, dev-muted) are the `whitelist` in `src/redux/store.ts`. `src/app/_layout.tsx`'s `ThemeBridge` (same shape as Solitaire's `components/ThemeBridge.tsx`) and `FeedbackBridge` (same shape as LightCycles' `components/Providers.tsx`) read them and dispatch `themeActions`/`hapticActions`/`soundActions.initialize` on change; a `PersistGate` just inside `ReduxProvider` holds rendering until rehydrated. This is what makes the Settings dialog's Appearance picker and Vibrate toggle survive a relaunch (both used to be hardcoded `initialValue`s with no `onChange`, so they reset every launch). Added 2026-10-14. No `sound` sources are passed, since Sound is hidden (`hideSound`).
- **Stats and achievements** are the `achievements` slice (`src/redux/achievementsSlice.ts`, `@tastic/achievements`' `createAchievementsSlice`), also in the persist `whitelist`; `hooks/useGameStats` reads and writes it through `useAchievements` (`select`/`actions`), the flagship games' pattern. Moved off the package's old AsyncStorage namespace 2026-10-15 with @tastic/achievements 0.6, with no import of old stats (the app was unreleased).
- **AsyncStorage-backed context providers** (`hooks/useGameSettings`, `useProfiles`) for settings and profiles. `match` is per-match state and deliberately not persisted.

## CI

`.github/workflows/ci.yml` now uses the shared reusable workflow (`infinitetoken/Workflows/.github/workflows/npm-ci.yml@v1`, defaults to `npm run verify`) - previously hand-rolled (`npm ci && npm run ci`). The `ci` npm script was renamed to `verify` and its scope narrowed to match the fleet standard (see Tooling above). `.github/workflows/deploy.yml` is separate and unrelated (tag-triggered Vercel web deploy) - left untouched.

## Xcode 26 image pin (remove on Expo SDK 58)

`eas.json` pins the `preview` and `production` iOS builds to `macos-tahoe-26.5-xcode-26.6` (set fleet-wide 2026-10-14). An app linked against the iOS 27 SDK aborts at launch on iOS 27 ("UIScene life cycle is required for apps built with this SDK") unless it adopts the UIScene life cycle, which SDK 57's native template doesn't do and SDK 58's does. A build made with Xcode 26 runs fine on iOS 27. **When this app moves to Expo SDK 58, remove both `ios.image` pins and this section**, so builds go back to EAS's default image for the SDK. Local builds (`eas build --local`, `expo run:ios`) ignore the pin and use this Mac's Xcode 27; `plugins/withSceneDelegate.js` (listed in `app.json`, added fleet-wide 2026-10-15) makes them run on iOS 27 by wiring SDK 57's own `ExpoAppSceneDelegate` the way SDK 58's template does: `AppDelegate` conforms to `ExpoReactNativeFactoryProvider` and stops creating the window and overriding the Linking methods, `Info.plist` gets the scene manifest, and `SceneDelegate.swift` joins the app target. It edits `AppDelegate.swift` last (a finalized mod, whatever the `app.json` order), keeps any lines other plugins add after `startReactNative` (`@tastic/edge-guard`'s `_ = tastic_edgeGuardSwizzle`), throws on anything else unexpected rather than half-apply, and does nothing on SDK 58+. **On SDK 58, also delete the plugin and its `app.json` entry.** Solitaire's CLAUDE.md records how it was verified.
