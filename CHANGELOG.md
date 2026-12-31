# Changelog

## 1.4.0 — 2026-12-31 (RUN-34)

### Added
- `scripts/serve_static.js` — dependency-free Node static server with safe path handling, MIME types, directory listing, HEAD support, and `--host`/`--root` options.
- `scripts/test_serve_static.js` — smoke test for pages, assets, MIME types, directory listing, HEAD, and traversal/dotfile blocking.
- `docs/REDMI_A1_GUIDE_FA.md` — short Persian Android phone-testing guide.
- `RUN34_REPORT_2026-12-31.md` — inspection, server/preview findings, test results, blockers, and user instructions.

### Changed
- `scripts/serve.sh` now uses the Node static server; Python is no longer required.
- RUN-33 Redmi A1 package points to the Node server and the Persian guide.
- README documents phone-only testing and the server command.

### Notes
- No cloud preview/port-forwarding URL was available or verified; no public deployment or tunnel was created.
- The phone-local Node server is for local testing only. Actual Redmi A1 execution/results are pending the user.
- No engine selection, city build, deployment, APK/AAB, or Expo EAS Build.

## 1.3.0 — 2026-12-31 (RUN-33)

### Added
- `RUN33_BASELINE_2026-12-31.md` — baseline git/evidence/tooling record.
- `RUN33_REPORT_2026-12-31.md` — defects, fixes, tests, limitations, and delivery checklist.
- `docs/ADAPTIVE_GRAPHICS_VALIDATION_RUN33.md` — adaptive implementation/execution validation.
- `docs/WONDERLAND_BLOCKER_RUN33.md` — precise Wonderland blocker and user-run procedure.
- `docs/REDMI_A1_TEST_PACKAGE_RUN33.md` — phone-first Redmi A1 test package.
- `docs/REDMI_A1_RESULTS_TEMPLATE_RUN33.md` — fillable device results template.
- `docs/ENGINE_COMPARISON_MATRIX_RUN33.md` — three-engine matrix with A–E evidence labels.
- `scripts/validate_run31_evidence.js` and `benchmark/results/run33_evidence_validation.json`.

### Fixed
- Harness v2: isolated 8 s sampling window via page `resetStats()`/`frameCount()` hooks, per-run harness version, timestamped console/request events, error counts, and an evidence-overwrite guard (`--overwrite` required to replace existing results).
- Both RUN-31 pages now expose p95 frame time, long-frame count, and asset-import load time in diagnostics (UI-only; measurement logic otherwise preserved).
- Corrected RUN-32 inconsistencies: raw file count (18, not 20), adaptive demo location (summary JSONs), PlayCanvas heap profile count (3/3, not 2/3), failed-request counts, README node count (56 nodes / 55 meshes), and the Wonderland harness script reference.
- `scripts/serve.sh` binding limitation documented; RUN-33 adds a phone-first LAN/localhost procedure.

### Notes
- Existing RUN-31 result files remain v1 historical data and were not overwritten. v2 harness and page hooks are prepared for future runs; Playwright is not installed here, so v2 was not executed.
- No physical Redmi A1 test, no Wonderland runtime, no engine selection, no deployment, no APK/AAB/EAS build.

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
