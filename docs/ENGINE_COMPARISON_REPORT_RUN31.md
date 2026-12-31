# ENGINE COMPARISON REPORT — RUN-31

**Date:** 2026-12-31 · **Repository:** `saied13641372/nova-dream-city-engine-benchmark`
**Babylon.js 9.33.0 vs PlayCanvas 2.24.3 vs Wonderland Engine 1.6.1**
**Scope:** per `NOVA_DREAM_CITY_ZAI_EXECUTION_PLAN_RUN31_2026-12-31.md` Instructions 1–5. No winner is declared here; the recommendation lives in `docs/ENGINE_DECISION_BRIEF_RUN31.md` and still requires the user's explicit decision.

---

## Executive summary

RUN-31 rebuilt the benchmark comparison on a **new shared scene specification v1.1.0** (same unchanged GLB,
new Low/Balanced/High profiles, adaptive-system parameters) and ran **7 scripted scenarios per engine** —
startup/load, scene readiness, camera movement, object interaction, sustained rendering, memory behaviour,
and recovery after leave/re-enter — with **3 repetitions per profile** (18 measured runs + 2 adaptive-mode
demonstrations) plus 8 genuine screenshots from the running scenes.

- **Babylon.js and PlayCanvas: genuinely executed and measured** in this environment.
- **Wonderland: not executed** — its mandatory desktop editor cannot run here; nothing was bypassed or fabricated.
- All measurements are **HEADLESS-SIMULATED** (SwiftShader software rasterizer). They are real for this
  environment and are **not** device performance numbers.
- **Redmi A1 and every physical device: NOT TESTED.**

## What changed vs RUN-28 (conditions preserved where required)

| Aspect | RUN-28 | RUN-31 |
|---|---|---|
| Shared GLB | 912,772 B, 55 meshes | **UNCHANGED** (byte-identical; comparability with RUN-28 tables preserved) |
| Profiles | REALISTIC / MOBILE (kept in RUN-28 pages) | NEW Low / Balanced / High on dedicated `run31` pages, defined in `scene.json` v1.1.0 |
| Scenarios | cold/warm start + sustained rendering | + camera movement, object interaction, memory sampling, recovery, adaptive demo |
| Interaction | pointer automation on RUN-28 pages | same + tap-select verification with 3/3 success required to count |
| Adaptive capabilities | none (documented plan only) | prototype profiles + LOD + hysteresis auto-mode + diagnostics panel (still prototype-class) |

The RUN-28 pages and their results are untouched. RUN-31 numbers are only comparable to RUN-31 numbers
(profile definitions differ from RUN-28's REALISTIC/MOBBILE).

## Test environment (fully disclosed)

| Item | Value |
|---|---|
| Execution environment | Headless Linux sandbox, no display server |
| Browser | Headless Chromium 143 (Playwright 1.57) |
| Graphics backend | **SwiftShader — software rasterizer** (WebGL2 available, WebGPU present but unused/unmeasured) |
| Viewport | 1280×720, deviceScaleFactor 1 |
| Repetitions | 3 per engine per profile; each run includes 7 scenarios + recovery pass |
| Metrics unavailable | texture memory (no supported browser API), true device touch latency |

## Measured results (medians of 3 reps — HEADLESS-SIMULATED, not device-representative)

### Startup / load / recovery

| | Babylon low | Babylon balanced | Babylon high | PC low | PC balanced | PC high |
|---|---|---|---|---|---|---|
| Cold start (ms) | 646 | 833 | 617 | **352** | **325** | **342** |
| Warm reload (ms) | 198 | 277 | 185 | **115** | **120** | **123** |
| Re-enter after leave (ms) | 488 | 591 | 595 | **279** | **309** | **301** |

PlayCanvas reloads/re-enters roughly **2× faster** across all profiles — consistent with its ~3.3× smaller JS payload
(2.92 MB vs 9.73 MB raw) and matching RUN-28's cold-start finding in a different scenario set.

### Rendering (8 s sustained window, SwiftShader)

| | Babylon low | Babylon balanced | Babylon high | PC low | PC balanced | PC high |
|---|---|---|---|---|---|---|
| Avg FPS | 3.19 | 2.67 | 2.04 | **4.17** | 2.83 | 2.78 |
| Frame p50 (ms) | 367.3 | 450.9 | 166.1 | **100.7** | 407.9 | 511.4 |
| Frame p95 (ms) | 706.7 | 929.1 | 1526.0 | **759.9** | 1015.0 | 1047.8 |
| Draw calls | 5,939 | 5,093 | **3,892** | **27** | **72** | **96** |
| Triangles | 51,144 | 51,144 | 70,560 | **18,672** | 21,660 | 26,968 |
| JS heap (MB) | 61.0 | 51.0 | 54.2 | 40.1 | **29.8** | 42.6 |

Environment-valid relative findings (these ARE meaningful for planning):
1. **Draw calls:** PlayCanvas issues 27–96 draw calls for the same scene; Babylon 3,892–5,939 (its
   per-mesh pipeline + shadow pipeline cost). For a low-end GPU this is the single most decision-relevant gap.
2. **Payload:** PlayCanvas ships ~70% less JavaScript for the same scene — decisive on Android Go data plans.
3. **LOD evidence:** rendered triangles scale exactly as specified — PC 26,968 → 21,660 → 18,672 and
   Babylon 70,560 → 51,144 as profiles step High → Balanced/Low with proxies armed.
4. **Heap:** PlayCanvas used less heap in all 3 profiles; Babylon's extra sky/pipeline meshes cost memory.
5. **FPS itself is NOT a winner-deciding metric here** (CPU rasterizer). Both engines kept the scene stable for
   the full window with zero long-frame crashes.

### Interaction & recovery

| Scenario | Babylon | PlayCanvas |
|---|---|---|
| Scripted orbit drag + page-internal input→frame latency | measured, 0.1–0.2 ms | measured, 0.2 ms |
| Tap-select building (3 reps/profile) | **9/9 successful** | **9/9 successful** (after RUN-31 fix, see below) |
| Console errors across 9 runs per engine | **0** | 1 transient harness fetch failure (1 rep); page still completed |

**Honest correction discovered in RUN-31:** the RUN-28 PlayCanvas page wrapped `camera.pick()` in a try/catch that
silently swallowed the fact that **PlayCanvas 2.24.3's engine-only build has no `camera.pick()`** — selection had
never actually been verified on that engine. RUN-31 implemented and verified a screen-space nearest-center hit-test
fallback (documented in the code and the test matrix). This is exactly the kind of gap the four-state tracking is
meant to surface.

## Adaptive-graphics prototype (Instruction 4)

Both engines implement the same spec (`scene.json` v1.1.0 + `docs/ADAPTIVE_GRAPHICS_SPEC.md`):

- **Profiles:** Low (pixel-ratio 1.0, shadows 512/off, no post, LOD at 35 u, p95 budget 50 ms) / Balanced
  (≤1.5 ratio, 1024 shadows, LOD at 55 u, 33 ms) / High (native, 2048 filtered shadows, ACES+Bloom/MSAA, full meshes, 20 ms).
- **Diagnostics panel:** active profile + budget, draws, triangles, mesh count, LOD proxies armed/active, heap,
  page-internal latency, switch count — visible in every screenshot.
- **Adaptive auto mode with hysteresis:** 4 s sampling windows, 3 consecutive bad windows to drop one level,
  4 consecutive good windows to raise, 6 s grace, HUD banner on every switch, switch log with p95 and reason.
  Demonstrated end-to-end in both engines: exactly **one controlled downgrade (balanced → low)** fired in the
  45 s stress demo, reason "budget exceeded ×3" logged; no oscillation.
- **Temperature:** no device-temperature API is read (none is permission-safe on the web); frame-time signals only.
- **Not implemented (documented, not hidden):** instancing (GLB has 55 unique meshes), texture compression/KTX2,
  occlusion culling, HLOD, region streaming — all remain v1.7 backlog items, equally scoped for every engine.
- **30 FPS Low-profile target on Redmi A1: still a target only.** No device measurement exists.

Full capability matrix: `docs/ENGINE_TEST_MATRIX_RUN31.md`.

## Wonderland Engine (unchanged, honest)

Still blocked: the desktop editor is mandatory and cannot run in this headless environment; no legitimate headless
authoring path exists (`docs/PHASE3_WONDERLAND_LIMITATION.md`). No workaround, no fabricated evidence.
Wonderland therefore has **zero measured cells** in every table above and cannot be scored on execution evidence.

## Evidence files

| Evidence | Path |
|---|---|
| Merged summary | `benchmark/results/benchmark_summary_run31.json` |
| Per-run raw data (18 reps) plus adaptive demo data embedded in the summary JSONs | `benchmark/results/raw_run31/*.json`; `benchmark/results/benchmark_summary_run31*.json` |
| Screenshots (8, from the live scenes) | `benchmark/screenshots/run31/*.png` |
| Test/scenario matrix | `docs/ENGINE_TEST_MATRIX_RUN31.md` |
| Baseline audit (Instruction 1) | `docs/RUN31_BASELINE_AUDIT.md` |
| Adaptive spec (RUN-30, unchanged) | `docs/ADAPTIVE_GRAPHICS_SPEC.md` |
| Wonderland limitation | `docs/PHASE3_WONDERLAND_LIMITATION.md` |
| Reproduce commands | `node scripts/run_benchmark_run31.js babylon` / `playcanvas` |

## Verdict

**NO FINAL WINNER — unchanged from RUN-28/30.** The evidence base is still insufficient for a binding decision:
(1) all rendering numbers are software-rasterizer measurements; (2) Wonderland has zero executed evidence;
(3) no physical-device data exists. What RUN-31 adds is a materially stronger, reproducible relative comparison
(payload, draw calls, startup, memory, interaction, adaptive behaviour) and working prototype capabilities on the
two executable engines. The evidence-based recommendation (non-binding) is in
`docs/ENGINE_DECISION_BRIEF_RUN31.md` — the user decides.
