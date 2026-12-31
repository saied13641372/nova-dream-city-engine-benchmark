# ENGINE TEST MATRIX — RUN-31

**Date:** 2026-12-31 · **Repository:** `saied13641372/nova-dream-city-engine-benchmark`
**Shared scene:** `shared-assets/models/dream-city.glb` (912,772 B, 55 meshes — byte-identical for every engine) + `scene.json` v1.1.0 (one spec: lighting, cameras, profiles, adaptive params, vehicle behaviour).
**Evidence classes:** `HEADLESS-SIMULATED` = headless Chromium 143 + Playwright 1.57 on SwiftShader (software rasterizer), 1280×720, 3 reps per cell. `AUTOMATED-BROWSER` = real GPU browser (not available in this sandbox). `PHYSICAL-DEVICE` = real handset (not performed).

**HONESTY RULES:** SwiftShader FPS/frame numbers are real measurements of THIS environment only and are NOT device-representative. Wonderland Engine has NO measured cells — it cannot run without its mandatory desktop editor (`docs/PHASE3_WONDERLAND_LIMITATION.md`, not bypassed). Redmi A1 and every physical device: NOT TESTED.

## 1. Scenario coverage matrix

| Required scenario (Instruction 2 §5) | Babylon.js 9.33.0 | PlayCanvas 2.24.3 | Wonderland 1.6.1 |
|---|---|---|---|
| Startup / load (cold, warm, re-enter, reload) | MEASURED (headless) | MEASURED (headless) | NOT TESTED (blocked) |
| Scene readiness (`__bench.ready`) | MEASURED | MEASURED | NOT TESTED (blocked) |
| Camera movement (scripted orbit drag) | MEASURED + page-internal input latency | MEASURED + page-internal input latency | NOT TESTED (blocked) |
| Object interaction (tap → selection label) | MEASURED, 3/3 reps successful | MEASURED, 3/3 reps successful (after fallback fix, see §4) | NOT TESTED (blocked) |
| Sustained rendering (8 s window × 3 reps) | MEASURED (headless) | MEASURED (headless) | NOT TESTED (blocked) |
| Memory behaviour (JS heap samples, growth) | MEASURED | MEASURED | NOT TESTED (blocked) |
| Recovery (leave → re-enter → reload) | MEASURED | MEASURED | NOT TESTED (blocked) |
| Physical-device session (Redmi A1 checklist) | NOT TESTED ON DEVICE | NOT TESTED ON DEVICE | NOT TESTED ON DEVICE |
| Visual quality (screenshots from live scene) | CAPTURED (headless renderer) | CAPTURED (headless renderer) | NONE (never rendered) |

## 2. Scene-content matrix (same GLB for all engines)

| Required content (Instruction 2 §3) | Present in shared scene | Evidence |
|---|---|---|
| Terrain/ground with material variation | YES (grass + dirt textures) | GLB nodes `terrain`, textures |
| Short road | YES (asphalt + markings texture) | GLB node `road` |
| Sidewalk | YES (×3) | GLB nodes `path_1/2/3` |
| Small building, readable architectural detail | YES (×3: walls/windows/roof/door) | GLB nodes `building_N_*` |
| Trees + modest vegetation | YES (14 trees + 8 bushes) | GLB nodes `tree_*`, `bush_*` |
| Controllable vehicle | PROTOTYPE DRIVE MODE (movable placeholder: drag throttle/steer, stays on road X-axis) + AI mode; identical spec in both engines | `scene.json §vehicle.drive`, run31 pages |
| Sky / directional+ambient / shadows | YES engine-side; Babylon renders gradient dome, PlayCanvas uses flat horizon clear color under SwiftShader (documented limitation) | `docs/PHASE7_VISUAL_COMPARISON.md` |
| Touch-friendly camera + selection | YES (drag/pinch orbit, walk, tap-select) | run31 pages |

## 3. Metrics matrix (medians of 3 reps, headless SwiftShader — NOT device-representative)

| Metric (unit) | Babylon low | Babylon balanced | Babylon high | PlayCanvas low | PlayCanvas balanced | PlayCanvas high |
|---|---|---|---|---|---|---|
| Cold start (ms) | 646 | 833 | 617 | **352** | **325** | **342** |
| Warm reload (ms) | 198 | 277 | 185 | **115** | **120** | **123** |
| Re-enter after leave (ms) | 488 | 591 | 595 | **279** | **309** | **301** |
| Avg FPS (env-invalid for device claims) | 3.19 | 2.67 | 2.04 | **4.17** | 2.83 | 2.78 |
| Frame p50 (ms) | 367.3 | 450.9 | 166.1 | 100.7 | 407.9 | 511.4 |
| Frame p95 (ms) | 706.7 | 929.1 | 1526.0 | **759.9** | 1015.0 | 1047.8 |
| Long frames > 50 ms (see raw) | yes | yes | yes | yes | yes | yes |
| Draw calls | 5,939 | 5,093 | **3,892** | **27** | **72** | **96** |
| Rendered triangles | 51,144¹ | 51,144¹ | 70,560¹ | **18,672**¹ | 21,660¹ | 26,968¹ |
| JS heap (MB) | 61.0 | 51.0 | 54.2 | 40.1 | **29.8** | 42.6 |
| Engine JS transfer (B) | 9,731,130 | 9,731,130 | 9,731,130 | **2,922,324** | 2,922,324 | 2,922,324 |
| GLB transfer (B) | 913,072 (shared) | 913,072 | 913,072 | 913,072 (shared) | 913,072 | 913,072 |
| Selection success (of 3 reps) | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| Page-internal input→frame latency (ms) | 0.1–0.2 | 0.2 | 0.1–0.2 | 0.2 | 0.2 | 0.2 |
| Texture memory | UNAVAILABLE (no supported browser API; not estimated) | — | — | UNAVAILABLE | — | — |
| True device touch latency | NOT TESTED ON DEVICE | — | — | NOT TESTED ON DEVICE | — | — |
| Console errors / failed requests (18 runs total) | 0 / 3 | 0 / 3 | 0 / 3 | 0 / 1 | 0 / 2 | 1 / 3² |
| Totals | 0 / 9 | | | 0 / 1 | 0 / 2 | 1 / 3 |

¹ Triangles differ by profile because RUN-31's prototype LOD swaps vegetation proxies at profile-specific distances
(Babylon high = 70,560 includes its extra sky-dome mesh + pipeline; the shared GLB alone is 26,968).
PlayCanvas low/balanced/high show real LOD-driven reductions (18,672 / 21,660 / 26,968).
² One PlayCanvas high rep has a console `TypeError: Failed to fetch` and two failed requests; other failed-request entries are late/duplicate fetch records without console errors. All 18 runs report `ready: true` and GLB transfer `913072`. The raw data does not include timestamps/sequencing, so late-versus-causal cannot be proven. See `benchmark/results/run33_evidence_validation.json` and `docs/ADAPTIVE_GRAPHICS_VALIDATION_RUN33.md`.

## 4. Adaptive-graphics capability matrix (Instruction 4)

| Capability | Babylon.js | PlayCanvas | Wonderland |
|---|---|---|---|
| Low / Balanced / High profiles (scene.json §profiles) | IMPLEMENTED (UI buttons) | IMPLEMENTED (UI buttons) | DOCUMENTED ONLY (blocked) |
| Numeric thresholds from benchmark evidence | IMPLEMENTED (p95 budgets 50/33/20 ms; RUN-28-derived) | IMPLEMENTED | DOCUMENTED ONLY |
| LOD prototype (runtime low-poly vegetation proxies) | IMPLEMENTED via native `addLODLevel` (36 proxies) | IMPLEMENTED via per-frame distance switch (36 proxies; engine-only build has no native LOD API) | DOCUMENTED ONLY |
| HLOD | NOT IMPLEMENTED (documented as future work) | NOT IMPLEMENTED | DOCUMENTED ONLY |
| Instancing / batching | NOT IMPLEMENTED (GLB has 55 unique meshes) | NOT IMPLEMENTED (engine auto-batching observed: 27–96 draw calls) | DOCUMENTED ONLY |
| Texture compression + mipmaps | NOT IMPLEMENTED (GLB embeds PNG; mipmaps engine-default) | NOT IMPLEMENTED | DOCUMENTED ONLY |
| Frustum culling | ENGINE DEFAULT (implicit; counters exposed) | ENGINE DEFAULT (implicit) | DOCUMENTED ONLY |
| Occlusion culling | NOT IMPLEMENTED | NOT IMPLEMENTED | DOCUMENTED ONLY |
| Shadow / post-FX / resolution budgets per profile | IMPLEMENTED (512/1024/2048 shadow maps; MSAA 1↔4; bloom off/on; scaling 1.0/1.5/native) | IMPLEMENTED (shadow off/1024/2048; pixel ratio 1.0/1.5/native; tone mapping) | DOCUMENTED ONLY |
| Region streaming + disposal | NOT IMPLEMENTED (single-GLB scene; documented) | NOT IMPLEMENTED | DOCUMENTED ONLY |
| In-scene diagnostics panel | IMPLEMENTED (profile, budget, draws, tris, meshes, LOD armed, heap, latency, switch count) | IMPLEMENTED (same fields) | NOT POSSIBLE (blocked) |
| Adaptive auto mode with hysteresis (3 bad / 4 good windows, 6 s grace, HUD banner) | IMPLEMENTED; demo run: 1 controlled downgrade balanced→low, reason logged | IMPLEMENTED; demo run: 1 controlled downgrade balanced→low, reason logged | NOT POSSIBLE (blocked) |
| Device-temperature reading | NOT IMPLEMENTED (no permission-safe web API; frame-time signals only — per v1.7 §53.2) | NOT IMPLEMENTED (same) | DOCUMENTED ONLY |
| Profiles measured (headless) | YES (table §3) | YES (table §3) | NO |

Raw evidence: `benchmark/results/benchmark_summary_run31.json` and per-engine summaries contain the 18 reps plus adaptive demo data; `benchmark/results/raw_run31/*.json` contains the 18 rep files (no separate adaptive-demo raw files). Screenshots: `benchmark/screenshots/run31/*.png` (8 valid 1280×720 PNGs).

Reproduce:
```bash
node scripts/run_benchmark_run31.js babylon      # one engine per invocation
node scripts/run_benchmark_run31.js playcanvas
```
(The harness spawns its own static server on 127.0.0.1:8941.)

## 5. Wonderland status (unchanged, honest)

- Still **NOT TESTED** and **NOT RUNNABLE** in this environment: the desktop editor is mandatory and there is no
  supported headless scene-authoring path (`docs/PHASE3_WONDERLAND_LIMITATION.md`).
- No authentication, licensing or account restriction was bypassed. No simulated "Wonderland run" was fabricated.
- Wonderland rows above stay empty by design; it remains a candidate engine with zero executed evidence.
