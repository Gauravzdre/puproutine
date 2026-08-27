# PupRoutine

PupRoutine is a shared dog routine memory app for busy households. It is built from the official Expo SDK 57 template so one TypeScript codebase can run on web, Android, and iOS.

## Design Source

All visual design for this MVP comes from Google Stitch.

- Stitch project: `projects/15104905428768912062`
- Light design system: `assets/17649941618229542165`
- Dark design system: `assets/11783473993523668224`
- Light dashboard screen: `projects/15104905428768912062/screens/041a3457ce2e424e9703c7af96e14f9c`
- Dark dashboard screen: `projects/15104905428768912062/screens/ab07397f2cac41c1b56190224c2f0c9a`
- Saved Stitch artifacts: `docs/stitch/*.html`

The implementation translates those Stitch screens into React Native components and shared theme tokens in `src/design/stitch.ts`.

## Persistence

Phase 1 uses free local persistence on every target:

- Android/iOS: `expo-sqlite`
- Web: `localStorage` through the same persistence interface

The app stores a local routine snapshot containing:

- selected theme
- selected tab/filter
- reminder completion
- summary counts
- routine timeline events

The storage API lives in `src/storage/routine-store.ts`, platform adapters live in `src/storage/routine-database.*.ts`, and the React hook lives in `src/hooks/use-routine-persistence.ts`.

## Firebase

Phase 2 starts with the Firebase JS SDK because this Expo app shares one TypeScript codebase across web, Android, and iOS.

- Local values live in `.env.local`.
- Committable placeholders live in `.env.example`.
- Firebase config validation lives in `src/firebase/config.ts`.
- Firebase app/Auth/Firestore initialization lives in `src/firebase/client.ts`.
- Firestore path helpers live in `src/firebase/firestore-paths.ts`.
- Email authentication lives in `src/firebase/auth-service.ts`.
- Password reset and account deletion are available from the Settings tab.
- Default household bootstrap lives in `src/firebase/household-service.ts`.
- Live routine event sync lives in `src/firebase/event-sync.ts` and `src/hooks/use-cloud-events.ts`.

After sign-in, PupRoutine creates a default household, member record, and Bruno dog profile. Routine actions save locally first, then sync into Firestore. The app also listens to the dog event collection with Firestore realtime updates so another signed-in household device sees timeline changes automatically.

Firebase Analytics is intentionally not initialized yet. The web SDK Analytics package is browser-oriented, while PupRoutine needs web, Android, and iOS behavior to stay aligned. Add analytics later as a platform-aware feature.

## RevenueCat

PupRoutine is wired for RevenueCat subscriptions through `react-native-purchases`.

- Subscription service code lives in `src/purchases/revenuecat.ts`.
- The Settings > Subscription panel fetches the current RevenueCat offering, shows available packages, purchases a selected package, and restores purchases.
- The entitlement id defaults to `premium`.
- Product ids to create in Google Play and RevenueCat: `premium_monthly` and `premium_annual`.
- Target prices: `$3.99/month` and `$29.99/year`.

Add these public RevenueCat keys to `.env.local` after creating the RevenueCat project/apps:

```bash
EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY=goog_your-key
EXPO_PUBLIC_REVENUECAT_IOS_API_KEY=appl_your-key
EXPO_PUBLIC_REVENUECAT_WEB_API_KEY=rcb_your-key
EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID=premium
```

In-app purchases need a native development or production build. They will not work inside Expo Go.

## Run Locally

```bash
pnpm install
pnpm run web
```

Android and iOS use the same Expo project:

```bash
pnpm run android
pnpm run ios
```

## Production Builds

The EAS build profiles live in `eas.json`.

```bash
npx eas-cli@latest login
npx eas-cli@latest build --profile preview --platform android
npx eas-cli@latest build --profile preview --platform ios
npx eas-cli@latest build --profile production --platform android
npx eas-cli@latest build --profile production --platform ios
```

Native identifiers are configured in `app.json`:

- Android package: `com.gauravzdre.puproutine`
- iOS bundle identifier: `com.gauravzdre.puproutine`

## Store Launch

Launch materials live in `docs/store` and legal drafts live in `docs/legal`.

- Release checklist: `docs/store/release-checklist.md`
- Store listing draft: `docs/store/store-listing.md`
- Privacy policy: https://puproutine-legal.netlify.app/privacy
- Terms of service: https://puproutine-legal.netlify.app/terms
- Account deletion: https://puproutine-legal.netlify.app/account-deletion

Support email for store listings: `grvbhardwaj2497@gmail.com`.

## Verification

```bash
pnpm test
pnpm run typecheck
pnpm run build:web
```

The static web export is written to `dist/`.
