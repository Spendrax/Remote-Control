# TV Remote

Finds Roku, Samsung (Tizen) and LG (webOS) TVs on your Wi-Fi with SSDP and controls them: power, volume, mute, arrows/OK, back, home.

## Get it on the phone

Every push to `main` runs the **Build APK** workflow (about 10 minutes). When it finishes, open the repo's **Releases** page on the phone, download `tv-remote.apk` from the newest release, and open it. To rebuild without a code change: Actions → Build APK → Run workflow.

## Build the APK yourself

Needs a development build (it uses a native UDP module), so Expo Go won't work.

**Option A: on your PC** (Node 20+, JDK 17, Android SDK):

```bash
npm install
npx expo prebuild -p android
cd android && ./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release.apk
```

**Option B: in the cloud** (free Expo account):

```bash
npm install
npx eas-cli build -p android --profile preview
```

Copy the APK to the phone and open it (allow "Install unknown apps" for your file manager).

## Before using it

- **Roku:** Settings → System → Advanced system settings → Control by mobile apps → *Enabled* (or *Permissive*).
- **Samsung / LG:** the first time you connect, the TV shows a prompt. Accept it. The app saves the token so the TV only asks once.

## Code map

| File | Role |
|---|---|
| `src/ssdp.ts` | M-SEARCH message, brand detection from the reply |
| `src/discovery.ts` | Sends the searches, collects replies for 3 s |
| `src/brands/*.ts` | One file per brand, all return `{ send(key), close() }` |
| `src/tokens.ts` | Pairing tokens in the phone's secure storage |
| `src/components/` | TV list and remote pad screens |

Adding a brand: one file in `src/brands/`, one line in `src/brands/index.ts`, its SSDP target in `src/ssdp.ts`.

`npm test` checks the SSDP parsing. `npx tsc --noEmit` typechecks.
