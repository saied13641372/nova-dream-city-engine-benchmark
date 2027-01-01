# RUN-38 Part 1 — Remaining Blockers

## Rendering and engine validation

- **Browser rendering remains unverified.** The Node tests validate state/source contracts,
  not WebGL output. Run Babylon.js and PlayCanvas in a real WebGL2 browser and confirm
  scene visibility, input, console cleanliness, and teardown.
- **Wonderland Engine is not a working renderer here.** `engines/wonderland/` has an import
  project and reference component, but no official Editor-generated runtime JavaScript,
  WASM, or data bundle. A legitimate Editor export and license review are required; do not
  synthesize a fake runtime or bypass access controls.
- **Scene equivalence is incomplete.** Both game renderer sources procedurally consume the
  same `CityWorld.js` district data and `scene.json` specification, but the benchmark GLB
  is not loaded by the gameplay scene and visual parity has not been checked.
- **The loading path has no real-browser proof yet.** Unit tests verify streamed byte
  progress and one-time script injection using a stub DOM. Blob script execution, CSP,
  service-worker caching, retry, and memory overhead need testing in the target browser.

## Gameplay and performance scope

- The RUN-37 game is a local prototype, not a complete production game. Its location
  activities, player/vehicle motion, collision, interiors, animation, progression,
  persistence recovery and content are partial; see
  [`RUN37_GAMEPLAY_COMPLETION_REPORT.md`](./RUN37_GAMEPLAY_COMPLETION_REPORT.md).
- No real district streaming, production-optimized shared models, texture compression,
  GPU-memory budget or long-session resource measurements were established.
- Low/Balanced/High profiles are code-level settings; they do not prove a target FPS or
  acceptable heat/battery behavior on weak devices.
- No server-authoritative transactions or offline reconciliation service exists.

## Device and product gates

- Physical Redmi A1 testing is required for rendering, touch/camera, FPS/p95, load time,
  stability, storage behavior, heat and battery. None are measured by this delivery.
- Android WebView integration and Android lifecycle/bridge testing are explicitly outside
  RUN-38 Part 1 and remain unstarted.
- No production engine is selected. Keep candidates available until the user reviews
  evidence and explicitly approves a choice.
- Do not build APK/AAB, deploy/publish, or integrate into another project without separate
  explicit authorization.
