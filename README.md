# ScanBite mobile

See the [development and deployment guide](AGENTS.md) for code ownership, release steps and verification.

The Expo client scans product barcodes and recognizes label text on the device with native ML Kit. Only reviewed text and scan data go to the API.

## Run locally

Use Node 24 and Corepack. Run commands from this repository. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to a reachable API. For local development use the computer's LAN address on a phone or `http://10.0.2.2:4000` on the Android emulator. Keep secrets out of public Expo variables.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm exec expo run:android
```

Install the Android native toolchain first. For iOS use `corepack pnpm exec expo run:ios` on macOS with Xcode. ML Kit requires a native development build. Once it is installed, use `corepack pnpm dev` to start Metro. Rebuild after changing native dependencies or plugins.

## Working on the code

- `app/index.tsx` coordinates the scan stages. `src/scan/` contains capture controls, barcode scanning, label review, results and styles.
- `contracts/` is a local package. `session.ts` manages scan steps, `client.ts` manages requests and `use-label.ts` manages label edits and cancellation. Keep this directory in sync with scanbite-web. When the API changes, check `index.mjs`, `index.d.mts` and `barcode.test.mjs` against scanbite-app. Nutrition rules live in the API.

Run `corepack pnpm test`, `corepack pnpm typecheck` and `corepack pnpm format:check` before committing. Apply formatting with `corepack pnpm format`. Use `corepack pnpm bundle` to export both JavaScript bundles to `dist/`. This does not compile native applications.

## Device checks

With the API in sample mode, choose **Try a sample**, submit the review and calculate two servings. Expect 240 kcal. On a device, verify camera permission denial, barcode entry and scanning, photo picker and capture, and cancellation during OCR. Edit text while OCR runs and confirm **Keep edited text** preserves the edit. Start over and confirm the old photo and barcode are gone.
