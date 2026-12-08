# Android build

The Android app wraps the web build (`dist/index.html`) in a [Capacitor](https://capacitorjs.com/) WebView.
The native project lives in `android/` and is committed; the web files copied into it are not.

- App id / package name: `com.onurbaykal.tennis`
- Launcher name: Pixel Tennis (in-game title: The AoB's Pixel Tennis)
- Portrait only, immersive fullscreen (system bars hidden until swiped in), screen kept awake
- Min Android 8.0 (API 26), target API 37

## Get an APK without installing anything

Every push to `main` and every pull request runs the **Android** workflow
(`.github/workflows/android.yml`). Open the run in the GitHub Actions tab and download the
`pixel-tennis-debug-apk` artifact. Unzip it and install `app-debug.apk` on a phone
(allow "install unknown apps" for your browser or file manager), or `adb install app-debug.apk`.

You can also start the workflow by hand from the Actions tab ("Run workflow").

## Build locally

Needs Node 24+ (the Capacitor CLI requires it), JDK 21 and the Android SDK (easiest: install Android Studio).

```sh
npm install
npm run android:apk    # vite build + cap sync + gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk

npm run android:sync   # after changing game code: rebuild and copy into android/
npm run android:open   # open the project in Android Studio (run on a device/emulator from there)
```

## Release signing (Google Play)

Release builds need your own upload keystore. Nothing secret is stored in the repo.

1. Create a keystore once and keep it (and its passwords) safe. Losing it means you cannot update the app:

   ```sh
   keytool -genkeypair -v -keystore pixel-rally-upload.jks -alias upload \
     -keyalg RSA -keysize 2048 -validity 10000
   ```

2. **Locally:** create `android/keystore.properties` (git-ignored):

   ```properties
   storeFile=/absolute/path/to/pixel-rally-upload.jks
   storePassword=...
   keyAlias=upload
   keyPassword=...
   ```

   Then `cd android && ./gradlew bundleRelease` (AAB for Play) or `assembleRelease` (APK).

3. **On GitHub Actions:** add these repository secrets (Settings → Secrets and variables → Actions):

   | Secret                      | Value                                         |
   | --------------------------- | --------------------------------------------- |
   | `ANDROID_KEYSTORE_BASE64`   | output of `base64 -w0 pixel-rally-upload.jks` |
   | `ANDROID_KEYSTORE_PASSWORD` | keystore password                             |
   | `ANDROID_KEY_ALIAS`         | key alias, e.g. `upload`                      |
   | `ANDROID_KEY_PASSWORD`      | key password                                  |

   When `ANDROID_KEYSTORE_BASE64` is set, the workflow also builds a signed release APK and AAB
   and uploads them as the `pixel-tennis-release` artifact.

Before each Play upload, bump `versionCode` (and `versionName`) in `android/app/build.gradle`.

## App icon and splash

The icon (a tennis ball hitting a white court line, "eagle eye" style) is pixel art drawn by
`scripts/icon/generate.py` on a 54×54 grid, which maps to the 108dp adaptive-icon canvas
(1 grid pixel = 2dp, so every density scales by a whole number). It writes the adaptive
foreground and background layers, the legacy square and round icons, the portrait and landscape
splash images, and `android/app/ic_launcher-playstore.png` (512×512 for the Play listing).

```bash
pip install pillow
python3 scripts/icon/generate.py android android/app/src/main/res   # regenerate resources
python3 scripts/icon/generate.py preview /tmp/icons                  # preview sheet of variants
```

On Android 12+ the system splash shows the adaptive icon on the court blue
(`windowSplashScreenBackground`); older versions show `drawable*/splash.png`.

## Known gaps

- **Fonts** (Press Start 2P, Pixelify Sans) load from Google Fonts, so without a network
  connection the game falls back to system fonts. Bundling them locally would fix that.
