# NOVA DREAM CITY — Independent Standalone City-Building and Exploration Game

NOVA DREAM CITY is planned as an independent, family-friendly 3D city-building and
exploration game. This repository currently contains the benchmark and technical prototype
foundation—not a complete game. The engine is **not selected**; production implementation
is gated on the user's explicit approval.

The preserved RUN-28/RUN-30/RUN-31 benchmark compares three web 3D engines on
**the same shared test scene**:

| Engine | Version | Status in this benchmark |
|---|---|---|
| [Babylon.js](https://www.babylonjs.com/) | 9.33.0 | Implemented, rendered, measured |
| [PlayCanvas Engine](https://playcanvas.com/products/engine) | 2.24.3 | Implemented, rendered, measured |
| [Wonderland Engine](https://wonderlandengine.com/) | 1.6.1 | Prepared import project — **not executed** (desktop editor required; documented honestly) |

**This repository is fully independent.** The existing repositories
`saied13641372/nova-dream-city` and `saied13641372/Korosnova-1` were not touched.
Nothing in this project is to be merged, copied, or connected to Korosh Nova, Nora,
Private Teacher, or any other repository.

**Current status:** independent web-game prototype, including a procedurally generated
48-plot Founders District and connected local gameplay systems. It is not a complete
production game. The benchmark GLB remains a separate test asset. Babylon.js and
PlayCanvas game renderers have source implementations but were not browser-verified;
Wonderland remains blocked on a legitimate Editor export. No final engine is selected.
No APK/AAB, EAS build, deployment, or publishing has been performed or authorized.

## The benchmark scene and game scene

The historical Babylon.js and PlayCanvas benchmark pages use the shared test assets in
`shared-assets/`. The gameplay prototype instead builds its 48-plot district from the
engine-neutral data in `game/core/CityWorld.js`; it does **not** load the benchmark GLB.
`scene.json` provides shared camera and lighting values where the adapters can use them.
The Wonderland import project has no exported runtime, so it does not currently render
either scene.

The GLB (`shared-assets/models/dream-city.glb`, 912,772 bytes, 26,968 unique triangles,
55 nodes) remains a benchmark test asset, not an equivalent 48-plot city asset. Its
sources and licenses are documented in `shared-assets/ASSET_LICENSES.md`.

## Run it

```bash
scripts/serve.sh            # serves at http://127.0.0.1:8931
# Babylon:    http://127.0.0.1:8931/engines/babylon/index.html
# PlayCanvas: http://127.0.0.1:8931/engines/playcanvas/index.html
```

No build step, no npm install for the apps, no CDN at runtime — engines are vendored
locally (`engines/*/vendor/`, licenses included).

## Interactive features (both implementations)

Orbit camera (mouse + touch, pinch zoom) · Walk mode (WASD + touch drag + on-screen
buttons) · Building/vehicle selection (click/tap) · Moving vehicle with spinning wheels ·
Real-time directional shadows · FPS counter · Graphics quality panel ·
**Realistic / Mobile profile switch**.

## Benchmark (reproducible)

```bash
scripts/serve.sh &                       # 1. serve
node scripts/run_tests.js                # 2. automated interaction tests
NODE_PATH=<global node modules> node scripts/run_benchmark.js   # 3. 12 measured runs
python3 scripts/build_assets.py          # (optional) regenerate the shared assets
```

- Results: `benchmark/results/benchmark_summary.json` + per-run raw files.
- Screenshots from running scenes: `benchmark/screenshots/`.
- Environment disclosure and honesty rules: `docs/PHASE5_BENCHMARK_RESULTS.md`.

## Independent gameplay shell

The dependency-free gameplay implementation is available at
`http://127.0.0.1:8931/game/index.html`. It uses a shared Persian, RTL, mobile-first
UI and engine-neutral gameplay state:

- `game/core/` — shared 8×6 plot map, nine location definitions, inventory, local economy,
  staged construction, starter home, vehicles, pets, missions, progression and save/load.
- `game/engine/` — separate Babylon.js and PlayCanvas procedural city builders plus an
  honest Wonderland adapter that reports its unavailable Editor-built runtime.
- `game/engine-demo.html` — direct candidate test routes.
- `android-shell/` — independent WebView source scaffold; no Android build has been run.
- `tests/` — Node.js automated checks for save data and gameplay transitions.

Run `npm test` for the dependency-free unit checks, or `npm run serve` to serve the
repository locally. No engine purchase or paid API is used.

RUN-38 Part 1 audit, implementation evidence, test outcomes, and remaining blockers are
recorded in [`RUN38_PART1_IMPLEMENTATION_REPORT.md`](./docs/RUN38_PART1_IMPLEMENTATION_REPORT.md),
[`RUN38_PART1_TEST_RESULTS.md`](./docs/RUN38_PART1_TEST_RESULTS.md), and
[`RUN38_PART1_REMAINING_BLOCKERS.md`](./docs/RUN38_PART1_REMAINING_BLOCKERS.md).

## Part 3 status

Three graphics profiles and a bounded adaptive frame manager are implemented in
`game/core/GraphicsSystem.js`. District and release metrics are documented honestly in
`docs/PART3_ACCEPTANCE_REPORT_FA.md`; run `npm run metrics` for local file-size measurements.
Real browser, WebGL, device FPS, memory, battery and thermal measurements remain untested.

RUN-36 documents the architecture foundation; RUN-37 documents the playable prototype
and its unimplemented/blocking areas. See
[`RUN36_MASTER_SPEC_AUDIT.md`](./docs/RUN36_MASTER_SPEC_AUDIT.md),
[`RUN36_WEB_ANDROID_ARCHITECTURE.md`](./docs/RUN36_WEB_ANDROID_ARCHITECTURE.md),
[`RUN36_ENGINE_INTEGRATION.md`](./docs/RUN36_ENGINE_INTEGRATION.md),
[`RUN36_IMPLEMENTATION_STATUS.md`](./docs/RUN36_IMPLEMENTATION_STATUS.md),
[`RUN37_GAMEPLAY_COMPLETION_REPORT.md`](./docs/RUN37_GAMEPLAY_COMPLETION_REPORT.md),
[`RUN37_TEST_RESULTS.md`](./docs/RUN37_TEST_RESULTS.md),
[`RUN37_REMAINING_BLOCKERS.md`](./docs/RUN37_REMAINING_BLOCKERS.md), and
[`RUN37_ANDROID_WEB_INTEGRATION.md`](./docs/RUN37_ANDROID_WEB_INTEGRATION.md).

## Key documents

| Document | Content |
|---|---|
| `ENGINE_COMPARISON_REPORT.md` | Final report — **NO FINAL WINNER** (insufficient evidence; read the reasons) |
| `docs/PHASE1_TECHNICAL_RESEARCH.md` | Versions, licenses, WebGL2/WebGPU, editor requirements |
| `docs/PHASE4_GRAPHICS_PROFILES.md` | Realistic vs Mobile profile definitions |
| `docs/PHASE5_BENCHMARK_RESULTS.md` | All measured numbers with environment disclosure |
| `docs/PHASE6_COMPATIBILITY.md` | What was tested vs NOT TESTED (Redmi A1 = NOT TESTED) |
| `docs/PHASE7_VISUAL_COMPARISON.md` | Screenshot-based visual review |
| `docs/PHASE3_WONDERLAND_LIMITATION.md` | Why Wonderland was not executed (no fabrication) |
| `docs/ADAPTIVE_GRAPHICS_SPEC.md` | **RUN-30** — Low/Balanced/High profiles, LOD/HLOD, streaming, memory budgets, Redmi A1 targets (planning; 30 FPS Low target = not yet achieved) |
| `RUN30_REPORT_2026-12-31_GITHUB_ACCESS_RECOVERY_AND_ADAPTIVE_GRAPHICS.md` | **RUN-30** — access audit, push recovery, doc additions |
| `engines/wonderland/README.md` | Import project + exact manual steps |
| `docs/RUN31_BASELINE_AUDIT.md` | **RUN-31** — baseline audit: verified RUN-30 commits, v1.7 §52/53 gap classification |
| `docs/ENGINE_COMPARISON_REPORT_RUN31.md` | **RUN-31** — 7-scenario, 3-profile comparison (NO FINAL WINNER; headless class labeled) |
| `docs/ENGINE_TEST_MATRIX_RUN31.md` | **RUN-31** — scenario/capability matrices with measured medians |
| `docs/ENGINE_DECISION_BRIEF_RUN31.md` | **RUN-31** — recommendation brief (user decides; no selection made) |
| `docs/DEVICE_TEST_PACKAGE_RUN31.md` | **RUN-31** — Redmi A1 test package (NOT TESTED ON DEVICE) |
| `NOVA_DREAM_CITY_RUN35_ANDROID_TEST.zip` | **RUN-35** — compact offline Android test package |
| `NOVA_DREAM_CITY_RUN35_ANDROID_TEST.sha256` | **RUN-35** — SHA-256 checksum for the ZIP |
| `docs/REDMI_A1_GUIDE_FA.md` | **RUN-35** — phone-only Persian setup, Termux commands, local URLs, and troubleshooting |
| `docs/REDMI_A1_RESULTS_TEMPLATE_FA.md` | **RUN-35** — Persian phone-fillable device results template |
| `RUN31_REPORT_2026-12-31.md` | **RUN-31** — delivery report + four-state checklist |
| `docs/MASTER_GAME_ARCHITECTURE.md` | **Part 1** — proposed modular game architecture and verified baseline gaps |
| `docs/WORLD_DESIGN_MASTER.md` | **Part 1** — 8×6 Founders District map, required destinations, and district expansion plan |
| `docs/ENGINE_FINAL_DECISION.md` | **Part 1** — evidence dossier and separate non-binding engine recommendations; no engine selected |
| `docs/PART1_IMPLEMENTATION_PLAN.md` | **Part 1** — gated Part 2 roadmap, risks, and approval requirements |
| `docs/PART2A2B_IMPLEMENTATION_STATUS_FA.md` | **Part 2A/2B** — exact implemented, partial, missing and blocked systems |

## Honesty rules honoured in this benchmark

- No fabricated measurements — every number traces to a result file.
- Software rasterizer (SwiftShader) environment is disclosed everywhere.
- Physical device (incl. Redmi A1): **NOT TESTED** — marked as such, not claimed.
- Wonderland: prepared but not executed, without any pretense.
- No APK/AAB build, no Expo EAS build, no deployment, no paid services, no secrets.

## License

Benchmark code and generated assets: MIT + CC0 (see `LICENSE`).
Vendored engines keep their own licenses (`engines/*/vendor/LICENSE`):
Babylon.js — Apache-2.0; PlayCanvas — MIT. Wonderland Engine — proprietary (see docs).
