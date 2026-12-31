# Changelog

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
