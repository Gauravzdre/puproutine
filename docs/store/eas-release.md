# PupRoutine EAS Release Runbook

## EAS Project

- Expo account: `gaurav2497`
- EAS project: `@gaurav2497/puproutine`
- EAS project ID: `60d587d3-c7af-40f0-950d-24897f80597c`

## Production Environment Variables

Create these in the EAS `production` environment with `plaintext` visibility. They are client-side Firebase config values and must be available to the remote build worker.

- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `EXPO_PUBLIC_FIREBASE_APP_ID`
- `EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID`

Example:

```bash
eas env:create --environment production --visibility plaintext --name EXPO_PUBLIC_FIREBASE_PROJECT_ID --value your-project-id
```

## Android Production Build

```bash
npx eas-cli@latest build --profile production --platform android
```

The production profile outputs an Android App Bundle for Google Play.

Current Android production build:

- Build ID: `3530c69f-b2d0-4d10-bd4e-10fedfc81110`
- Profile: `production`
- Platform: Android
- Version code: `2`
- Logs: `https://expo.dev/accounts/gaurav2497/projects/puproutine/builds/3530c69f-b2d0-4d10-bd4e-10fedfc81110`

## Google Play Listing Assets

- App icon: `docs/store/assets/play-icon-512.png`
- Feature graphic: `docs/store/assets/feature-graphic-1024x500.png`
- Phone screenshots:
  - `docs/store/assets/phone-routine-1080x1920.png`
  - `docs/store/assets/phone-timeline-1080x1920.png`
  - `docs/store/assets/phone-medical-1080x1920.png`
  - `docs/store/assets/phone-stats-1080x1920.png`

## Google Play Console Status

- Default store listing is saved in draft and pending review submission.
- AI-generated asset labels were applied for the uploaded listing graphics.
- Internal tester list created and selected: `PupRoutine internal testers`
- Internal tester email: `grvbhardwaj2497@gmail.com`
