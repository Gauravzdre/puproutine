# PupRoutine Release Checklist

## Codebase

- [x] Expo SDK 57 universal codebase for web, Android, and iOS.
- [x] Light and dark app modes based on Google Stitch design artifacts.
- [x] Firebase email authentication.
- [x] Password reset from Settings.
- [x] Two-step account deletion action from Settings.
- [x] Firestore household bootstrap.
- [x] Firestore realtime routine event sync.
- [x] Local persistence for offline use.
- [x] EAS development, preview, and production build profiles.
- [x] EAS project linked to `@gaurav2497/puproutine`.
- [x] Android package and iOS bundle identifier configured.
- [x] Native build numbers configured.
- [x] Minimal native permissions declared.
- [x] Privacy policy draft.
- [x] Terms of service draft.
- [x] Store listing draft.

## Before Store Submission

- [x] Publish privacy policy and terms pages on the production web domain.
- [x] Publish account deletion instructions on the production web domain.
- [x] Replace placeholder support email with `grvbhardwaj2497@gmail.com`.
- [x] Generate Google Play app icon, feature graphic, and phone screenshots.
- [ ] Create App Store Connect app record for `com.gauravzdre.puproutine`.
- [x] Create Google Play Console app record for `com.gauravzdre.puproutine`.
- [ ] Add Firebase authorized domains for the production web domain.
- [x] Add Firebase config values to the EAS `production` environment.
- [ ] Configure Google sign-in OAuth client IDs if Google auth is required for launch.
- [x] Create reviewer test account and add it to store review notes.
- [x] Create and select Google Play internal tester list.
- [ ] Run an Android preview build on a physical device.
- [ ] Run an iOS TestFlight build on a physical device.
- [x] Upload store listing graphics in Google Play Console.
- [ ] Capture required screenshots for every Apple store locale and device class.
- [ ] Complete Apple privacy nutrition labels.
- [x] Complete Google Play Data Safety form.
- [ ] Confirm Firestore production rules are published.
- [ ] Submit production Android App Bundle.
- [ ] Wait for Android EAS production build `3530c69f-b2d0-4d10-bd4e-10fedfc81110` to complete.
- [ ] Submit production iOS build through TestFlight/App Review.

## Commands

```bash
pnpm test
pnpm run typecheck
pnpm run build:web
npx eas-cli@latest build --profile preview --platform android
npx eas-cli@latest build --profile preview --platform ios
npx eas-cli@latest build --profile production --platform android
npx eas-cli@latest build --profile production --platform ios
```
