# ScanBite mobile

See the [development and deployment guide](AGENTS.md) for code ownership, release steps and verification.

The Expo client opens directly to a scanner. Sign in to keep a private scan history, compare products, save favourites and confirm meals in a food diary. Pull the dashboard up by its handle to track confirmed intake, water and weight. **Scan as guest** retains the original stateless analysis, calorie and swap workflow without saving personal data.

Label photos stay on the device and ML Kit extracts editable text. Product review supports additional front, ingredients and nutrition photos from the gallery. A separate food photo workflow asks before sending a compressed image for a Gemini estimate through the API. Profile pictures are optional JPEGs stored with the profile. Never put a Gemini key, database URL or signing secret in the app.

## API rollout and privacy

The Profile and onboarding pickers store centimetres and kilograms, including when displaying feet, inches and pounds. The interface is English. Dashboard and Diary show daily sodium, added sugar and total sugar. Use the dashboard bell to read reports and My Profile to select periods and local time.

Rebuild the native app with the picker and notifications packages, an EAS project ID and [Expo push credentials](https://docs.expo.dev/push-notifications/push-notifications-setup/). Local builds may supply the public project ID through `EXPO_PUBLIC_EAS_PROJECT_ID`. Confirm the notification channel, permission denial, delivery and sign-out on a physical device. Push is opt-in per signed-in session. Without credentials, reports remain available in the app.

The Render URL is the existing public API. Deploy compatible server changes and run migrations before releasing these clients. On an older API, guest label analysis is still available. The account, history, dashboard, Smart Swap and food photo routes need the updated API. Use a development database for tests, configure SMTP for verification and password reset, and configure Gemini for food photo estimates.

An access token stays in memory. SecureStore holds the rotating refresh token. Enable Face ID or fingerprint unlock in **My Profile → Security & privacy** on a supported device. Enrollment changes and unlock failures require a password. A device enrollment does not register a server passkey. Exports use the device share sheet and delete the local temporary JSON file afterward. Sign out to clear app session storage and cached account queries.

Analysis creates a snapshot when a signed-in user submits a review. Corrections create a new snapshot. The diary only changes after a separate confirmation. A retry of the same save or diary confirmation reuses its request ID. Energy, nutrient totals, score, recommendations and portion conversions come from the API. A dash denotes unavailable information. Nutrition progress requires targets set in the profile.

## Run locally

Use Node 24 and Corepack. Run commands from this repository. The app defaults to `https://scanbite-api-n1ay.onrender.com`. To test a different server, copy `.env.example` to `.env` and change `EXPO_PUBLIC_API_URL`. For local development use the computer's LAN address on a phone or `http://10.0.2.2:4000` on the Android emulator. Keep secrets out of public Expo variables.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm exec expo run:android
```

Install the Android native toolchain first. For iOS use `corepack pnpm exec expo run:ios` on macOS with Xcode. ML Kit requires a native development build. Once it is installed, use `corepack pnpm dev` to start Metro. Rebuild after changing native dependencies or plugins.

## Standalone Android APK

### Download ScanBite for Android

Download the current test APK from the [ScanBite Android release](https://github.com/dipal0708/scanbite-mobile/releases/download/v1.0.0-android-test2/ScanBite-Android.apk), or scan this QR code on your Android phone.

![QR code to download the ScanBite Android APK](assets/android-download-qr.png)

To build an installable APK with Expo EAS, follow the [account and signing setup](AGENTS.md#deploy-android-or-ios-with-expo-eas) and run `npx eas-cli@latest build --platform android --profile apk`. The `apk` profile embeds the Render URL and the JavaScript bundle. Install the downloaded APK on an Android device. Metro is only needed for the development client.

For a local Windows build with JDK 17 and the Android SDK configured, run these commands in PowerShell. The generated Expo project uses a test signing key by default. Use the signed production profile for store distribution.

```powershell
corepack pnpm install --frozen-lockfile
$env:EXPO_PUBLIC_API_URL = 'https://scanbite-api-n1ay.onrender.com'
corepack pnpm exec expo prebuild --platform android --no-install
Set-Location android
.\gradlew.bat :app:assembleRelease
```

The local APK is at `android/app/build/outputs/apk/release/app-release.apk` relative to the repository root. Rebuild after changing the API URL. To check connectivity, enter `120 kcal per serving` without a barcode and calculate two servings. Expect 240 kcal even when the demo barcode is missing from the live catalog.

## Working on the code

- `app/index.tsx` coordinates startup, account state, capture, review, results and navigation. `src/scan/` contains camera controls, barcode handling, review and results. `src/ui.tsx` supplies shared controls, colors, typography and motion.
- `src/api.ts` owns account state, credential rotation and the shared query client. `src/Auth.tsx`, `src/Profile.tsx` and `src/Tracking.tsx` implement account, onboarding and dashboard screens.
- `contracts/` is a local package. `session.ts` manages scan steps, `client.ts` manages requests and `use-label.ts` manages label edits and cancellation. Keep this directory in sync with scanbite-web. When the API changes, check `index.mjs`, `index.d.mts` and `barcode.test.mjs` against scanbite-app. Nutrition rules live in the API.

Run `corepack pnpm test`, `corepack pnpm test:mobile`, `corepack pnpm lint`, `corepack pnpm typecheck` and `corepack pnpm format:check` before committing. Apply formatting with `corepack pnpm format`. Use `corepack pnpm bundle` to export both JavaScript bundles to `dist/`. This does not compile native applications.

## Device checks

With a development build, choose **Scan as guest → Enter barcode or label → Try a sample** against the API in sample mode. Submit the review and calculate two servings. Expect 240 kcal. On a device, verify camera permission denial, barcode entry and scanning, photo picker and capture, and cancellation during OCR. Edit text while OCR runs and confirm **Keep edited text** preserves the edit. Start over and confirm the old photo and barcode are gone.

Try a new test account and a returning account. Verify swipe and tap to open the dashboard, camera pause and resume, backgrounding, diary updates, history filters, biometrics and enrollment changes, daylight boundaries and logout. Check both a small phone with large text and a device with a display cutout. Rebuild the native development client after changing plugins. Store publishing and paid builds are separate release decisions.
