# Changelog

## 1.5.0 — 2027-01-02 (RUN-37 Part 2 prototype)

### Added
- Shared 48-plot, 8×6 Founders District data with roads, boundaries, nine locations,
  a starter home and separate procedural Babylon.js / PlayCanvas scene builders.
- Local plot selection, construction previews/rotation, material consumption and timed
  construction projects; property interiors/furniture, character colors, vehicles and pets.
- Optional daily/weekly missions, one-time achievement rewards, progression unlocks and
  persistent local transactions with idempotency keys and an explicitly unsent queue.
- RUN-37 gameplay, test, blocker and Android/Web integration reports.

### Notes
- This is a partial, source-level game prototype, not a completed city game. No browser,
  WebGL, Android emulator or Redmi A1 test was run; Wonderland still lacks an Editor export.
- Local wallet entries are not server-authoritative. No online transaction/sync service,
  Android package, deployment or engine selection was added.

## 1.4.0 — 2027-01-01 (RUN-36 Part 1)

### Added
- Common engine adapter/lifecycle/diagnostics contract with separate Babylon.js,
  PlayCanvas, and explicitly unbuilt Wonderland candidates.
- Same-origin asset manager, progress reporting, local versioned service-worker cache,
  error/retry handling and engine-selection demo route.
- Source-only independent Android WebView shell using appassets, origin-scoped
  WebMessageListener, offline asset staging, lifecycle/back/connectivity hooks and recovery.
- RUN-36 repository audit, architecture, engine integration and four-state status docs.
- Automated asset-manager and engine-contract tests.

### Notes
- No Android Gradle build, packaging, deployment, browser render or physical-device test
  was performed. No engine was selected.

## 1.3.0 — 2027-01-01 (Part 2A/2B and Part 3)

### Added
- Independent Persian RTL gameplay shell under `game/` with Babylon.js and PlayCanvas
  adapters and an honest unavailable-runtime adapter for Wonderland.
- Engine-neutral inventory, economy, construction, property, vehicle, animal, district,
  mission, event, and versioned local-save systems.
- Three real Low/Balanced/High graphics profiles and bounded frame hysteresis in
  `game/core/GraphicsSystem.js`.
- Planned district manifests for future Garden, Learning, Nature and Mystery districts.
- Automated Node checks for gameplay and adaptive graphics behavior.
- `docs/PART3_ACCEPTANCE_REPORT_FA.md` and local asset metrics output.

### Notes
- This delivery is a standalone gameplay foundation, not a complete production city.
- No APK/AAB, Android packaging, deployment or paid service was used.
- Redmi A1 rendering, FPS, memory, battery and thermal behavior remain NOT TESTED.
- Wonderland remains executable only after a legitimate editor-built runtime is available.

## 1.2.0 — 2026-12-31 (RUN-31)

### Added
- Shared scene spec v1.1.0 (`shared-assets/scene.json`): Low/Balanced/High profiles with
  numeric p95 budgets, adaptive-system parameters (hysteresis), prototype LOD proxy spec,
  drive-mode vehicle spec. GLB unchanged.
- RUN-31 benchmark pages for both executable engines (`engines/babylon/run31.*`,
  `engines/playcanvas/run31.*`): three profiles, in-scene diagnostics panel, prototype LOD
  (36 vegetation proxies), adaptive auto mode with 3-bad/4-good-window hysteresis and HUD
  switch banners, drive-mode vehicle, input-latency probe.
- Reproducible harness `scripts/run_benchmark_run31.js`: 7 scenarios (startup, readiness,
  camera movement, tap-select, sustained rendering, memory sampling, recovery), 3 reps x
  3 profiles per engine + adaptive demo; genuine screenshots in `benchmark/screenshots/run31/`.
- Docs: `RUN31_BASELINE_AUDIT.md`, `ENGINE_COMPARISON_REPORT_RUN31.md`,
  `ENGINE_TEST_MATRIX_RUN31.md`, `ENGINE_DECISION_BRIEF_RUN31.md`,
  `DEVICE_TEST_PACKAGE_RUN31.md`, `RUN31_REPORT_2026-12-31.md`.

### Fixed
- PlayCanvas selection: the engine-only 2.24.3 build has no `camera.pick()` (RUN-28 had
  silently swallowed this). RUN-31 adds a verified screen-space nearest-center hit test;
  tap-select now passes 9/9 on both engines.

### Notes
- All new measurements are HEADLESS-SIMULATED (SwiftShader) and labeled as such.
- Wonderland remains NOT TESTED (desktop editor required; not bypassed). Redmi A1 remains
  NOT TESTED. Low-profile 30 FPS target remains a target only. NO FINAL WINNER — the engine
  decision belongs to the user.


## 1.1.0 — 2026-12-31 (RUN-30)

### Added
- `docs/ADAPTIVE_GRAPHICS_SPEC.md` — new adaptive graphics direction from specification
  v1.7: Low/Balanced/High profiles, LOD/HLOD, instancing/batching, texture compression +
  mipmaps, frustum/occlusion culling, region-based streaming, memory budgets + unloading,
  performance monitoring with controlled quality reduction, frame-time stability and
  touch responsiveness, separate neighborhoods with controlled loading boundaries.
  Redmi A1 = minimum reference device; Low-profile 30 FPS = target only, NOT achieved,
  no physical-device testing performed.
- `RUN30_REPORT_2026-12-31_GITHUB_ACCESS_RECOVERY_AND_ADAPTIVE_GRAPHICS.md` — access
  audit, push recovery and evidence.

### Fixed
- GitHub push path recovered: local clone had no `origin` remote and the stored
  credential entry contained an empty password (root causes of the RUN-29 HTTP 403).
  Remote reconfigured; real push verified by comparing local and remote HEAD
  (see RUN-30 report).

### Notes
- RUN-28/29 benchmark results, comparison conditions and the NO-FINAL-WINNER verdict are
  unchanged. Wonderland access limitation remains documented and was not bypassed.

## 1.0.0 — 2026-12-30 (RUN-28)

### Added
- Shared procedural asset library (`shared-assets/`): terrain, road, paths, 3 residential
  buildings, vehicle, trees, bushes, PBR textures, `scene.json` spec, `ASSET_LICENSES.md`.
- Babylon.js 9.33.0 implementation (engines/babylon): full interactive scene, verified
  rendering + automated tests.
- PlayCanvas 2.24.3 engine-only implementation (engines/playcanvas): full interactive
  scene, verified rendering after documenting/working around a SwiftShader presentation
  bug (repro pages `debug_*.html` kept as evidence).
- Wonderland Engine prepared import project (engines/wonderland) with honest limitation
  documentation (desktop editor unavailable).
- Reproducible benchmark harness (scripts/run_benchmark.js, 12 measured runs) and
  interaction tests (scripts/run_tests.js).
- Results: benchmark/results/ (summary + raw per-run JSON) and screenshots from running
  scenes (benchmark/screenshots/).
- Documentation: PHASE1 research, PHASE4 profiles, PHASE5 results, PHASE6 compatibility,
  PHASE7 visual comparison, PHASE3 Wonderland limitation, final ENGINE_COMPARISON_REPORT
  with weighted evaluation and NO FINAL WINNER verdict.
