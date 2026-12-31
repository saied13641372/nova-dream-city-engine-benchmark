# NOVA DREAM CITY — Independent Realistic 3D Engine Benchmark (RUN-28 / RUN-30 / RUN-31)

A professional, fully isolated technical benchmark comparing three web 3D engines on
**exactly the same realistic scene**:

| Engine | Version | Status in this benchmark |
|---|---|---|
| [Babylon.js](https://www.babylonjs.com/) | 9.33.0 | Implemented, rendered, measured |
| [PlayCanvas Engine](https://playcanvas.com/products/engine) | 2.24.3 | Implemented, rendered, measured |
| [Wonderland Engine](https://wonderlandengine.com/) | 1.6.1 | Prepared import project — **not executed** (desktop editor required; documented honestly) |

**This repository is fully independent.** The existing repositories
`saied13641372/nova-dream-city` and `saied13641372/Korosnova-1` were not touched.

## The shared scene (one asset package, all engines)

`shared-assets/` contains ONE procedural asset package (all original, CC0):

- Realistic terrain (140 m, hills, natural surface variation)
- Grass vegetation + dirt paths, asphalt road with markings
- Three detailed residential buildings (facades with windows, roofs, doors)
- One vehicle (body + 4 correctly-oriented wheels, metallic paint PBR)
- 14 trees + 8 bushes, PBR bark/foliage
- `scene.json` — single source of truth: sun direction/intensity/color, hemisphere
  ambient, sky colors, camera positions (orbit + walk), vehicle behaviour, profiles

Every engine loads the **same GLB** (`models/dream-city.glb`, 912,772 bytes,
26,968 unique triangles, 56 nodes / 55 meshes) and the **same scene.json**. Asset sources and
licenses: `shared-assets/ASSET_LICENSES.md`.

## Run it

```bash
scripts/serve.sh            # serves at http://127.0.0.1:8931
# Babylon:    http://127.0.0.1:8931/engines/babylon/index.html
# PlayCanvas: http://127.0.0.1:8931/engines/playcanvas/index.html
```

No build step, no npm install for the apps, no CDN at runtime — engines are vendored
locally (`engines/*/vendor/`, licenses included).

### Phone-only testing (no laptop)

Run the dependency-free Node static server, then open the pages on the Redmi A1 with Chrome:

```bash
node scripts/serve_static.js 8000
```

- Babylon: `http://127.0.0.1:8000/engines/babylon/run31.html`
- PlayCanvas: `http://127.0.0.1:8000/engines/playcanvas/run31.html`

On the phone, run the same command inside Termux (`pkg install nodejs unzip`, then `node scripts/serve_static.js 8000`) after downloading/extracting the repository, or use a local static-file app as a fallback. Stop with `Ctrl+C`. The server blocks dotfiles, `node_modules`, and path traversal. See `docs/REDMI_A1_GUIDE_FA.md` for a short Persian guide and `docs/REDMI_A1_TEST_PACKAGE_RUN33.md` for the full procedure.

For LAN/cloud-preview use, bind explicitly with `--host 0.0.0.0` only when the network/preview path requires it. No public deployment is performed by this repository.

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
| `RUN31_REPORT_2026-12-31.md` | **RUN-31** — delivery report + four-state checklist |

## RUN-33 evidence repair and device preparation

| Document | Content |
|---|---|
| `RUN33_BASELINE_2026-12-31.md` | Baseline git/evidence/tooling record before changes |
| `RUN33_REPORT_2026-12-31.md` | RUN-33 defects, fixes, tests, limitations, and delivery checklist |
| `docs/ADAPTIVE_GRAPHICS_VALIDATION_RUN33.md` | Adaptive feature/code/execution validation and remaining gaps |
| `docs/WONDERLAND_BLOCKER_RUN33.md` | Precise Wonderland blocker and user-run next-step procedure |
| `docs/REDMI_A1_TEST_PACKAGE_RUN33.md` | Phone-first Redmi A1 test procedure and limitations |
| `docs/REDMI_A1_RESULTS_TEMPLATE_RUN33.md` | Fillable physical-device results template |
| `docs/ENGINE_COMPARISON_MATRIX_RUN33.md` | Three-engine matrix with evidence labels A–E |
| `scripts/validate_run31_evidence.js` | Read-only validation of committed RUN-31 evidence |
| `benchmark/results/run33_evidence_validation.json` | Validation output |
| `scripts/serve_static.js` | Dependency-free Node static server for phone/LAN testing |
| `scripts/test_serve_static.js` | Smoke test for the Node static server |
| `docs/REDMI_A1_GUIDE_FA.md` | Short Persian phone-testing guide |
| `RUN34_REPORT_2026-12-31.md` | RUN-34 Android/phone execution report and blockers |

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
