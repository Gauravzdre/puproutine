# PupRoutine Design

## Source Of Truth

All visual design comes from Google Stitch. The app uses paired Stitch light and dark dashboard screens plus Stitch design-system assets as the source for layout, color, spacing, controls, and tone.

## Platform

The codebase uses the official Expo SDK 57 template with Expo Router, React Native, React Native Web, TypeScript, and pnpm. The same app can be hosted on web and run on Android/iOS through Expo.

## MVP Screen

The first screen is the PupRoutine dashboard. It includes Bruno's household status, a light/dark toggle, last-24-hours summary chips, six one-tap routine actions, a locked feeding state, today's timeline, an upcoming dinner reminder, and bottom navigation labels for Routine, Timeline, Stats, and Settings.

## Theme Behavior

Light and dark modes are implemented from the paired Stitch screens. Shared tokens live in `src/design/stitch.ts`, and the dashboard toggles the whole screen through those token sets.

## Data Shape

The MVP uses local sample data in `src/data/routine.ts`. Routine events are append-only in shape so a cloud sync layer can be added later without changing the dashboard model.
