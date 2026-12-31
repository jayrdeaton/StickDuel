# TODO

What's left before 1.0.0. The store steps are in `store/README.md`.

- **Play Joust on iOS and Android.** It has only been played on the web. Run `npx expo prebuild --clean` first: an `ios/` from before the rename is still ArcheryDuel.
- **Try it on real phones:** how the pull feels under a thumb, how a two player joust fits four thumbs, sound levels, and smoothness on an older Android phone.
- **Rename the folder** (Jay) from `ArcheryDuel` to `StickDuel`, when no session has it open.
- **Add `VERCEL_TOKEN`** (Jay) to the GitHub repo's secrets, beside the two Vercel ids. Without it, a version tag's web deploy fails.
- **Add the store rating prompt before the first store build** (`@rific/review-prompt`, Jay's rule for every new app, 2026-12-30). It's native, so an update can't bring it. A duel won, once its result is on screen, is the good moment. CardTastic (`src/utils/reviewPrompt.ts`) is the example.
- **Store screenshots and art,** once the look is settled.
- **The websites, on hold until Jay says so** (2026-12-28: "I just am not ready to put it on the websites yet"). No version tag either, since one deploys the web build. Then: the Games-Web entry (slug `stickduel`), sending `/stickduel` to the `stickduel` Vercel project once 1.0.0 is deployed there, the GitHub repo's website link, and the other sites' games lists.
