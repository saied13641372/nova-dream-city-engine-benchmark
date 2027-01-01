# RUN-37 — Web game / Android shell integration status

## Independent components and local connection

- Web game source is under `game/`; its route remains independently testable at
  `http://127.0.0.1:8931/game/index.html` when `npm run serve` is running.
- Android shell source remains under `android-shell/`. It loads the bundled game on the
  virtual local HTTPS origin
  `https://appassets.androidplatform.net/assets/game/index.html` using
  `WebViewAssetLoader`; it does not open Chrome or expose a browser address bar.
- `android-shell/app/build.gradle.kts` stages `game/`, `service-worker.js`,
  `shared-assets/scene.json`, the Babylon.js and PlayCanvas runtime files and their
  license files. The game scene is procedurally generated; the unrelated 912 KB
  benchmark GLB is no longer staged in this app shell.
- The existing Kotlin source restricts navigation to the appassets origin, blocks
  external network loads and file/content access, and uses AndroidX
  `WebMessageListener` restricted to the local origin. No unrestricted legacy JS bridge
  fallback is used.

## Web-to-native and lifecycle contract

`game/game.js` exposes `window.NovaGame` hooks for native back, pause, resume, connectivity
and save notifications. The native listener accepts short main-frame local-origin status
messages, not credentials or game-account data. The user save is kept by the web
`SaveSystem` in local browser storage; Android's saved WebView state is separate from the
game save.

The game saves local state on lifecycle transitions, pauses rendering/movement and
resumes timers when visible. The WebView reports connectivity, but all wallet entries
remain local and unsent. There is no online sync endpoint. Failed local saves are shown
as errors instead of being reported as successful.

## Verification limits

RUN-37 ran source tests, JavaScript syntax checks and local HTTP status checks only.
`android-shell` was not Gradle-built or packaged; no emulator/WebView or physical Redmi A1
was available. These checks do not establish that native lifecycle ordering, appassets
service-worker caching, back handling, rendering or pause/resume work on Android.

Do not build or package an Android app as part of RUN-37. Any future standalone APK test
requires a separate, explicit user authorization after review. No project integration,
deployment, public hosting or final-engine choice is included.
