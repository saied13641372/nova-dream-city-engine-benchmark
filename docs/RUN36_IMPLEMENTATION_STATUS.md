# RUN-36 — Implementation and verification status

**Branch at start:** `main`
**Baseline:** `d9ec00feccff3ac3a51e8f7e64ad976fb8aa63c9`
**Scope:** RUN-36 Part 1 only before any later phase.

## Actual implementation

- Added `game/core/AssetManager.js`, versioned same-origin cache and streaming progress.
- Added `game/core/ErrorRecovery.js`.
- Added `game/engine/EngineAdapter.js` and expanded `EngineRegistry` to a common lifecycle,
  diagnostics, and failure contract.
- Refactored Babylon and PlayCanvas adapters to load only their selected local runtime,
  report scene/model progress, set mobile graphics values and clean engine resources.
- Kept Wonderland in the selector and test route, with an explicit missing-editor-runtime
  message rather than a fake scene.
- Added root `service-worker.js`; it precaches the game shell and stores selected runtime,
  scene and same-origin benchmark model assets on demand in a versioned cache. RUN-37's
  game renderer generates the 48-plot city from source rather than loading the benchmark GLB.
- Expanded `game/` with load/error recovery, connectivity state, engine selection,
  diagnostics, sensitivity settings, camera gestures and lifecycle pause/resume hooks.
- Added source-only Android WebView shell under `android-shell/`; its current staging task
  bundles the independent game, selected runtimes, and required scene spec (not the unused GLB).
- Added `game/engine-demo.html` for distinct engine selection URLs.
- Hardened local save validation and HTML rendering of save-derived identifiers.
- Added the four RUN-36 documents and refreshed raw file-size metrics.

## Reproducible checks actually run

- `npm test`: **13 tests passed, 0 failed** (asset cache/security, adapter contracts,
  save/load, inventory/economy, construction, property/vehicle/animal, missions,
  districts, graphics and hysteresis).
- `node --check` over game modules, service worker, tests and scripts: passed.
- `git diff --check`: passed after correction.
- Relative Markdown-link validation: passed.
- Narrow secret-assignment scan across game/scripts/tests/docs: no matches.
- Static HTTP smoke checks for game page, module, engine pages, scene and GLB: HTTP 200.
  This is only file-serving evidence, **not WebGL rendering**.
- Release metrics: `docs/PART3_RELEASE_METRICS.json` contains raw local file sizes; no
  runtime/FPS/device values were fabricated.

## Not executed

- Browser-visible tests/rendering, service-worker offline/reload test and console/request
  audit.
- Android Gradle sync, Kotlin compile, Android packaging, emulator install or WebView
  lifecycle test. Packaging is prohibited in this task.
- Physical Redmi A1/WebGL/FPS/memory/network/touch/battery/thermal test.
- Wonderland Editor import/export or runtime test.
- Remote production-host integration.

## Four-state interpretation

| Given | Implemented | Independently verified | Remaining/blocked |
|---|---|---|---|
| Web architecture, game modules, loading, local persistence, touch UX, offline preparation and adaptive profile requirements | Web shell, current prototype game systems, profile core, cache manager and service worker | Unit, syntax and HTTP tests only | Visual/functional browser and offline cache verification |
| Independent full-screen Android WebView with secure bridge/lifecycle | Kotlin/Gradle source scaffold, local asset route, WebMessageListener, back/pause/network/recovery code | Source inspection only | Gradle/Kotlin/emulator validation; APK explicitly prohibited |
| Three-engine shared interface with three retained candidates | Common contract; runnable-source adapters for two candidates; explicit unbuilt Wonderland adapter | Contract/failure tests | Actual engine startup and scene rendering; Wonderland requires Editor output |
| Master specification sections 11–18, 30, 44–46 audit | Audit against the RUN-36 text and actual repository evidence | File/code/tests cross-check | Referenced master specification file itself was not found in the repository |
| Redmi A1 minimum target | No device-specific performance claim | None | Physical device evidence is unavailable |

The RUN-36 work is not a claim of a finished game, an approved production engine, an
Android release, or Redmi A1 compatibility.
