# TV Remote

Finds TVs on your Wi-Fi (SSDP + mDNS) and controls them: power, volume, mute, arrows/OK, back, home.
Supports Roku, Samsung (Tizen), LG (webOS), Google TV / Android TV (incl. TCL, Xiaomi, Philips, Hisense on Google TV), Fire TV, Vizio SmartCast, Sony Bravia, Panasonic Viera and older (non-Android) Philips.
TVs the scan misses can be added by IP; the list is saved on the phone.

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
- **Google TV / Android TV:** the first time, the TV shows a 6-character code; type it in the app.
- **Fire TV:** Settings → My Fire TV → Developer options → ADB debugging ON. First time, accept "Allow USB debugging?" on the TV (tick "Always allow").
- **Vizio:** the first time, the TV shows a 4-digit PIN; type it in the app.
- **Panasonic:** Menu → Network → TV Remote App Settings → On. 2019+ models show a 4-digit PIN the first time.
- **Philips (non-Android):** nothing to set up; add it by IP. Android Philips: use Google TV.
- **Sony (non-Google):** Settings → Network → Home network → IP control → Authentication "Normal and Pre-Shared Key", set a key, then type it in the app.

The first Google TV or Fire TV connection makes the phone's key (about a minute, once).

## Code map

| File | Role |
|---|---|
| `src/ssdp.ts`, `src/mdns.ts` | Discovery messages, brand detection from replies |
| `src/discovery.ts` | Sends the searches, collects replies for 3 s |
| `src/brands/*.ts` | One file per brand, all return `{ send(key), close() }` |
| `src/brandInfo.ts` | Brand names, colors, setup hints |
| `src/net/` | TLS/TCP sockets, protobuf (Google TV), ADB packets (Fire TV), raw HTTPS (Vizio) |
| `src/crypto/` | The phone's RSA key + certificate, pairing math |
| `src/tokens.ts`, `src/savedTvs.ts` | Pairing tokens and the TV list, in the phone's secure storage |
| `src/components/` | TV list, add-by-IP form, remote pad, code popup |

Adding a brand: one file in `src/brands/`, one line in `src/brands/index.ts`, its discovery target (`ssdp.ts` or `mdns.ts`) and an entry in `src/brandInfo.ts`.

`npm test` checks discovery parsing and the protocol code. `npx tsc --noEmit` typechecks.
