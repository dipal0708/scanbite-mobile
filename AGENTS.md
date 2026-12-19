# ScanBite mobile development and deployment

## What we develop here

This Expo and React Native app scans barcodes, captures or picks label photos and recognizes text on the device with ML Kit. Users review the text, choose a diet and request analysis, portions and alternatives from the API.

| Change                                           | Start here                                                                 |
| ------------------------------------------------ | -------------------------------------------------------------------------- |
| Navigation and scan stages                       | `app/_layout.tsx` and `app/index.tsx`                                      |
| Camera, photo picker and barcode handling        | `src/scan/CaptureControls.tsx` and `src/scan/useBarcodeScanner.ts`         |
| Review, results and styling                      | `src/scan/LabelReview.tsx`, `src/scan/ScanResults.tsx` and `src/ui.tsx`    |
| Login, onboarding, user preferences and sessions | `src/Auth.tsx`, `src/Profile.tsx` and `src/api.ts`                         |
| Dashboard, history and diary                     | `src/Tracking.tsx`                                                         |
| Session state, API calls and OCR edits           | `contracts/session.ts`, `contracts/client.ts` and `contracts/use-label.ts` |
| Native identity, permissions and build profiles  | `app.json` and `eas.json`                                                  |

Keep label photos on the device. For food estimates only, obtain explicit consent before transmitting a compressed photo to the API. Profile photos are opt-in. Preserve manual entry when camera access is denied. Ignore cancelled OCR results and protect user edits. Nutrition rules belong in the API. Coordinate shared `contracts/` changes with scanbite-web and check the deployed API supports any new fields before releasing.

## Develop and verify

Use Node 24 and Corepack from the repository root. The package manager is pinned in `package.json`. Install with `corepack pnpm install --frozen-lockfile`. Keep `pnpm-lock.yaml` and `contracts/` in Git. The local `@scanbite/contracts` package resolves inside this checkout. Do not introduce dependencies on sibling folders.

Copy `.env.example` to `.env`. Set `EXPO_PUBLIC_API_URL` to a reachable API, using the computer's LAN address on a phone or `http://10.0.2.2:4000` on an Android emulator. ML Kit requires a native development build. Use `corepack pnpm exec expo run:android` with the Android toolchain or `corepack pnpm exec expo run:ios` on macOS with Xcode. Use `corepack pnpm dev` to restart Metro.

```sh
corepack pnpm test
corepack pnpm test:mobile
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm format:check
corepack pnpm bundle
```

The bundle command checks JavaScript exports. Test native builds on devices for permissions, barcode scanning, photo capture, picker access, OCR cancellation and editing during OCR. With the sample API, two servings of the matching sample should give 240 kcal.

## Deploy Android or iOS with Expo EAS

Use the tested revision of `dipal0708/scanbite-mobile`. The steps use the [EAS CLI](https://docs.expo.dev/build/setup/) through `npx` from this repository root.

1. Run `npx eas-cli@latest login` and confirm the Expo account with `npx eas-cli@latest whoami`. On first setup, use `npx eas-cli@latest init` to link the intended Expo project. Reuse an existing project when available. Verify the linked project with `npx eas-cli@latest project:info` and retain its project ID in app configuration.
2. Confirm Android package and iOS bundle identifier `com.scanbite.mobile` match the intended store listings. Check the user-facing app version and signing credentials. Reuse existing signing identities for updates. Keep signing keys and store credentials outside Git.
3. In the Expo project's [environment settings](https://docs.expo.dev/eas/environment-variables/manage/), set `EXPO_PUBLIC_API_URL` for both `preview` and `production` to their respective public HTTPS API URLs. This value ships in the app. Rebuild after changing it.
4. Select the platform and profile below. The `preview` profile builds an internal development client. Install it on a registered test device where required, start Metro with `corepack pnpm dev` and verify the local `.env` matches the intended test API. The `production` profile builds a signed store artifact and enables automatic build number increments.
5. For release, use the appropriate store developer account. Select the exact tested production build when submitting. Confirm the target track or listing before upload.

| Target                               | Build command                                                      |
| ------------------------------------ | ------------------------------------------------------------------ |
| Android internal                     | `npx eas-cli@latest build --platform android --profile preview`    |
| Standalone Android APK on Render API | `npx eas-cli@latest build --platform android --profile apk`        |
| iOS internal                         | `npx eas-cli@latest build --platform ios --profile preview`        |
| Android store                        | `npx eas-cli@latest build --platform android --profile production` |
| iOS store                            | `npx eas-cli@latest build --platform ios --profile production`     |

### Store submission

- **Android**. Create or confirm the Play Console app. For a manual release, upload the production AAB to internal testing. For [EAS Submit](https://docs.expo.dev/submit/android/), configure Google service account access and run `npx eas-cli@latest submit --platform android`. Verify the testing track and promote the tested release through Play Console.
- **iOS**. Confirm the App Store Connect app and Apple Developer access. Run `npx eas-cli@latest submit --platform ios`. After processing, verify the build in TestFlight, complete the listing and send it for [App Review](https://docs.expo.dev/submit/ios/).

If a release has a serious defect, pause any active staged rollout where available, keep older clients compatible with the API and ship a corrected build with a higher build number.
