# Changelog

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
