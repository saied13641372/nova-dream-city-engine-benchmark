# RUN-37 — Test results and changed files

## Automated tests executed

Command: `npm test`

**Result at final verification:** 16 passed, 0 failed.

The suite includes:

- Asset-manager same-origin policy, progress and versioned cache reuse.
- Three engine adapter contract/failure cleanup.
- Save corruption handling, default starter state and local transaction-queue round trip.
- Inventory/material consumption, plot occupancy and construction completion.
- Economy and mission duplicate-reward/idempotency behavior.
- Property, vehicle driving, pet adoption/care and low-frequency animal movement.
- Exact Founders District count (48 unique plots, nine locations) and location discovery.
- Progression achievement reward/unlock gating.
- District loading status and graphics profile/adaptive hysteresis.
- Service-worker local-scope precache and external-origin request rejection.

## Syntax and local HTTP checks

- `node --check` for the changed game modules, both procedural builders/adapters,
  Wonderland adapter and `service-worker.js`: **passed**.
- A local `npm run serve` HTTP smoke check returned **200** for each route/file:
  `/game/index.html`, `/game/game.js`, `/game/core/CityWorld.js`,
  `/game/engine/BabylonCityBuilder.js`, `/game/engine/PlayCanvasCityBuilder.js`,
  `/service-worker.js`, `/engines/babylon/index.html`,
  `/engines/playcanvas/index.html`, `/shared-assets/scene.json`, and the preserved
  `/shared-assets/models/dream-city.glb`.
- `git diff --check`: run before commit; result recorded in the final delivery message.

HTTP 200 verifies file serving only. It does **not** verify WebGL, successful rendering,
offline behavior, game interaction or Android compatibility.

## Not executed

- Browser-based visual/interactions tests: no Chromium/Chrome/Firefox executable or
  Playwright/Puppeteer/Selenium package was available in this environment.
- Babylon.js or PlayCanvas startup/rendering, camera gestures, asset release, FPS,
  browser memory, or visual parity.
- Service-worker install/activate/reload while offline or cache quota/upgrade behavior.
- Android Gradle sync/compile, asset-staging task, APK/AAB/package workflow, emulator or
  WebView bridge/lifecycle test. Android build and packaging remain prohibited.
- Wonderland Editor export/startup.
- Physical Redmi A1 test: rendering, stability, FPS, memory, touch, battery, temperature
  and crash recovery.

## Exact changed-file list

### Added

- `game/core/CharacterSystem.js`
- `game/core/CitySystem.js`
- `game/core/CityWorld.js`
- `game/core/ProgressionSystem.js`
- `game/engine/BabylonCityBuilder.js`
- `game/engine/PlayCanvasCityBuilder.js`
- `docs/RUN37_GAMEPLAY_COMPLETION_REPORT.md`
- `docs/RUN37_TEST_RESULTS.md`
- `docs/RUN37_REMAINING_BLOCKERS.md`
- `docs/RUN37_ANDROID_WEB_INTEGRATION.md`

### Modified

- `android-shell/app/build.gradle.kts`
- `game/core/AssetManager.js`
- `game/core/GameState.js`
- `game/core/MissionSystem.js`
- `game/core/SaveSystem.js`
- `game/core/Systems.js`
- `game/core/WorldSystems.js`
- `game/core/catalog.js`
- `game/engine/BabylonAdapter.js`
- `game/engine/EngineAdapter.js`
- `game/engine/EngineRegistry.js`
- `game/engine/PlayCanvasAdapter.js`
- `game/engine/WonderlandAdapter.js`
- `game/game.js`
- `game/index.html`
- `game/styles.css`
- `service-worker.js`
- `tests/engine_contract.test.js`
- `tests/game.test.js`
- `tests/service_worker.test.js`
- `README.md`
- `CHANGELOG.md`
- `docs/RUN36_WEB_ANDROID_ARCHITECTURE.md`
- `docs/RUN36_ENGINE_INTEGRATION.md`
- `docs/RUN36_IMPLEMENTATION_STATUS.md`

The RUN-35 benchmark package, its preserved benchmark scenes/results and original
benchmark GLB were not modified by RUN-37.

## Git delivery

The implementation commit is `0177fe3dd11f717326b1aa471d07adce2cc78b23`; it was pushed
to `origin/main` and verified by fetching and comparing local `HEAD` with `origin/main`.
The later report-metadata commit only adds this delivery record.
