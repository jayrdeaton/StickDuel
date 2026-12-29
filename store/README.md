# App Store

The listing's text is in `store.config.json` (repo root), pushed with `eas metadata:push`. The rest is set by hand in App Store Connect. Google Play's side is `store/google-play.md`.

## Jay's steps, in order

1. Play it on a phone and settle the look.
2. When you're ready for it to be on the web (on hold, `TODO.md`), release 1.0.0 by tagging it as it stands, once `VERCEL_TOKEN` is in the GitHub repo's secrets: `git tag -a v1.0.0 -m 1.0.0`, then `git push --follow-tags`. A release script would raise it to the next number first. The tag deploys the web build.
3. Release the Games-Web entry, so the listing's marketing URL works.
4. Take the screenshots and store art (below).
5. Build for production, and submit it to TestFlight. The first submit creates the app record: name "Stick Duel" (`eas.json`'s `appName`), bundle ID `com.infinitetoken.StickDuel`. If the name is taken, add what it is ("Stick Duel: Archery & Joust"), in `eas.json` and in `store.config.json`'s `title`.
6. `eas metadata:lint`, then `eas metadata:push`.
7. Fill in everything under "Set by hand", upload the screenshots, pick the build, and Add for Review.

## Screenshots (not taken yet)

Eight captioned shots at 1206x2622 (iPhone) and 2064x2752 (iPad), `ios.supportsTablet` being on: a bow at full draw on the hill, a headshot, two players on the cliff, the wall in a gale, two riders closing in, a rider knocked off their horse, the setup page, Stats.

## Set by hand in App Store Connect

**App Privacy:** "Yes, we collect data from this app", both types from the over-the-air update check (expo-updates). Nothing the player makes leaves the device.

| Data type | Purposes | Linked to the user | Tracking |
| --- | --- | --- | --- |
| Identifiers, Device ID | App Functionality, Analytics | No | No |
| Diagnostics, Crash Data | App Functionality | No | No |

**Age rating:** Cartoon or Fantasy Violence: Frequent (stick figures shoot each other with arrows and knock each other off horses with lances; a hit throws off dots of the player's color, and the loser falls over). No realistic violence, no blood, and None or No to everything else. Answer it by hand: eas-cli couldn't send the Social Media question when DuelTastic shipped.

**App Review notes:**

> No account or sign-in is needed, and there are no in-app purchases or ads.
>
> Stick Duel has two games, each for one player against the CPU or two players on one device. On a game's setup page, tap Players to choose. In Archery, players take turns: drag back anywhere on the field and let go to shoot. The buttons at the bottom step and duck. In Joust, both riders play at the same time: the Shield buttons can be tapped as often as you like, and the Lance buttons once each pass, once the horses are running. Two players each have their own side of the screen.
>
> How to Play opens over the field the first time a match starts. Tap Skip to go straight to it.
>
> Player profiles are shared through an App Group with other Tastic games by the same developer, if any are installed. No profile, progress or other game data leaves the device.

**Guideline 4.3 (too many similar apps):** App Review declined three of the fleet's classics shipped alone in October 2026. This app has two original games with a look of their own, which is the answer if it comes up.

**Content Rights:** third-party content, rights covered: the Bangers font (SIL Open Font License) and Material Design Icons (Apache 2.0). The sounds are made by `scripts/generate-sounds.mjs`; `win.wav` and `loss.wav` are from Jay's own set.

**Pricing and Availability:** free, everywhere except China mainland and Vietnam, as the rest of the fleet.

**Export compliance:** answered by `ITSAppUsesNonExemptEncryption: false` in `app.json`.
