# RUN-36 — Independent Web and Android architecture

## Product boundary

The browser game is the UI/gameplay source. `android-shell/` is an independent Android
host that embeds a bundled copy through AndroidX `WebViewAssetLoader`; the native shell
does not contain the game logic. Nothing depends on Korosh Nova, Nora, Private Teacher,
or their services.

## Web application

| Path | Responsibility |
|---|---|
| `game/index.html`, `game/styles.css`, `game/game.js` | Persian RTL game shell, loading/progress, status, settings, panels and mobile controls |
| `game/core/GameState.js` | Composition root for game systems, persistence, graphics and error handling |
| `game/core/AssetManager.js` | Same-origin validation, streaming progress, in-flight request sharing, versioned Cache API, object-URL disposal |
| `game/core/ErrorRecovery.js` | Recoverable error record and explicit retry operation |
| `game/core/SaveSystem.js` | Versioned local save and validation |
| `game/engine/EngineAdapter.js`, `EngineRegistry.js` | Shared renderer contract and configurable engine lifecycle |
| `service-worker.js` | Versioned shell cache and same-origin on-demand engine/model caching |
| `game/engine-demo.html` | Isolated engine-selection/test route (`?engine=babylon`, `playcanvas`, or `wonderland`) |

The service worker precaches the application shell. A chosen engine runtime and the
shared `scene.json` are fetched when needed and cached under the current `v2` cache.
Only same-origin requests are eligible. Local save data is separate from the asset cache.
The RUN-37 game scene is procedurally generated from `game/core/CityWorld.js` in either
renderer; the small GLB remains for the original benchmark routes, not the game route.

`performance.memory` is treated as a non-standard limited signal when present. Browser
temperature is not available and is not claimed. Unsupported metrics remain unavailable.
The adaptive manager uses frame-time windows and limits automatic quality recovery to a
capability-derived ceiling; user-selected High is explicit manual configuration.

## Android shell

Source-only scaffold:

- `android-shell/settings.gradle.kts`
- `android-shell/build.gradle.kts`
- `android-shell/gradle.properties`
- `android-shell/app/build.gradle.kts`
- `android-shell/app/src/main/AndroidManifest.xml`
- `android-shell/app/src/main/java/com/novadreamcity/shell/MainActivity.kt`

The Gradle `stageIndependentGameAssets` task is configured to copy only:

- `game/` and `service-worker.js`;
- `shared-assets/scene.json`;
- vendored Babylon.js runtime/loader and PlayCanvas runtime, including their license files.

It excludes the unused benchmark GLB, benchmark outputs, test fixtures, debug pages and
unrelated repository data. This staging task has **not** been executed or Android-built.

`MainActivity` loads the virtual HTTPS origin
`https://appassets.androidplatform.net/assets/game/index.html`. It disables file/content
access, mixed content, external network loads and multiple windows. Only internal
appassets navigation is accepted; outside navigation is rejected, never handed to Chrome.
The origin-restricted AndroidX WebMessageListener accepts only the short `ready` status
from the main frame. Native-to-web pause, resume, back and network notifications use
fixed `evaluateJavascript` calls; no credentials or caller-supplied URL are transmitted.
An old WebView without the secure message-listener feature shows recovery UI and does not
fall back to the less-restricted legacy JavaScript bridge.

Back first asks the web UI to close its active panel, then uses WebView history or exits.
Pause/resume calls the game lifecycle and saves local state. Connectivity is reported as a
status hint; gameplay assets/save do not require internet. Main-frame load errors show a
native retry view. WebView lifecycle/network callbacks have not been emulator-tested.

## Development and future production are separate

- **Local browser development:** `npm run serve`, then
  `http://127.0.0.1:8931/game/index.html`; use `game/engine-demo.html` for candidate
  routes. A normal browser needs localhost/HTTPS for service-worker features.
- **Android shell source:** bundles local game files through the Gradle staging task. It
  does not connect to a local dev server or external host, and no APK was built.
- **Future production:** no host, remote content endpoint, certificate policy, or release
  configuration is selected. Any future remote mode must be separately approved, use
  HTTPS, a fixed origin allowlist and no secrets in the WebView URL/bridge.

## Dependencies and checks

- Web runtime/game systems have no npm runtime dependencies (`package.json` uses Node's
  built-in test runner).
- Android sources declare Android Gradle Plugin `8.7.3`, Kotlin plugin `2.0.21`,
  `androidx.activity:activity-ktx:1.10.0`, and `androidx.webkit:webkit:1.12.1`.
  These are free/open-source project dependencies, but Gradle resolution/build was not
  run. No Android packaging command was run.
- RUN-36 checks: `npm test`, `node --check` over web modules and service worker, Markdown
  link scan, narrow secret-assignment scan and local HTTP smoke checks.

This source scaffold is not a released/verified Android application.
