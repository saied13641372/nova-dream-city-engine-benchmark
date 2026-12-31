# ENGINE COMPARISON REPORT
# NOVA DREAM CITY — Independent Realistic 3D Engine Benchmark (RUN-28)

**Babylon.js 9.33.0 vs PlayCanvas 2.24.3 vs Wonderland Engine 1.6.1**

Date: 2026-12-30 · Repository: `saied13641372/nova-dream-city-engine-benchmark`
Neither `nova-dream-city` nor `Korosnova-1` was modified during this benchmark.

---

## Executive summary

One shared, fully original asset package (procedural terrain, road, 3 residential
buildings, vehicle, 14 trees, bushes, textures and a single `scene.json` lighting/camera
spec) was rendered by **two working, measured implementations** (Babylon.js, PlayCanvas)
plus one **prepared but not executed** implementation (Wonderland Engine, blocked by its
mandatory desktop editor).

All performance measurements come from headless Chromium 143 on **SwiftShader (software
rasterizer)**. They are real measurements of this environment — they are not device
performance numbers. **The Redmi A1 and every other physical device were NOT tested.**

Because (a) all rendering measurements are software-renderer numbers, (b) Wonderland
could not be executed at all, and (c) no physical-device data exists, **the weighted
evaluation below does NOT elect a final winner.** The task explicitly requires
reporting **NO FINAL WINNER** when evidence is insufficient — and it is insufficient
for a binding decision.

## Engine versions

| Engine | Version researched / vendored | License |
|---|---|---|
| Babylon.js | 9.33.0 (2026-10-29) | Apache-2.0 |
| PlayCanvas Engine | 2.24.3 | MIT |
| Wonderland Engine | 1.6.1 (desktop editor) | Proprietary royalty model (free ≤ $120k/yr revenue, 10% above) |

## License comparison

| | Babylon.js | PlayCanvas Engine | Wonderland |
|---|---|---|---|
| Open source | Yes | Yes | No (closed runtime + editor) |
| Cost at zero revenue | Free | Free | Free |
| Cost above $120k/yr revenue | Free | Free | 10% royalty |
| Attribution burden | NOTICE file | Copyright notice | License agreement |
| Long-term risk for a zero-budget city project | None | None | Royalty trigger on success + vendor lock-in |

## Feature comparison

| Capability | Babylon.js | PlayCanvas | Wonderland |
|---|---|---|---|
| WebGL2 | Yes (default) | Yes (required) | Yes (required) |
| WebGPU | Yes (production, WGSL shaders) | Yes (production, incl. compute) | Yes since 1.5.0 (full parity) |
| glTF/GLB import | First-class (loaders package) | First-class (engine) | Via desktop editor pipeline |
| TypeScript | Excellent (TS-first) | Good (official .d.ts) | Good (TS component API) |
| Physics | Pluggable (Havok WASM official) | Ammo.js WASM | Built-in PhysX suite |
| Animation | Full (skeletons, morph, groups) | Full skeletal + glTF import | Full via editor pipeline |
| Editor required | No | No (engine-only path verified here) | **Yes — desktop GUI, mandatory** |
| Offline/local vendoring | Yes (verified: single-file vendor) | Yes (verified) | Yes after editor packaging |
| Doc/AI-code workflow | Code-first, docs + playground | Code-first (editor optional) | Editor-centric |

## Visual quality comparison (same shared scene)

Real screenshots: `benchmark/screenshots/` (see `docs/PHASE7_VISUAL_COMPARISON.md`).

- Same GLB, textures, lighting and camera by construction → quality differences observed
  are engine-rendering differences only.
- Both working engines render windows, roofs, vegetation, road, vehicle and shadows.
- Babylon (MSAA×4 + FXAA + ACES) shows marginally cleaner edges and deeper tone mapping
  in this environment; PlayCanvas shows mild aliasing under SwiftShader.
- PlayCanvas sky is a flat horizon clear color here (its manually-created sky-dome meshes
  fail to present under SwiftShader — engine/environment issue, documented with repro
  pages). Babylon renders a full gradient sky dome.
- **No meaningful realism gap** between the two executed engines with identical assets.

## Performance tables (SwiftShader, 3 reps each — NOT device-representative)

| Metric | Babylon realistic | Babylon mobile | PlayCanvas realistic | PlayCanvas mobile |
|---|---|---|---|---|
| Cold start (median) | 663 ms | 606 ms | **302 ms** | 397 ms |
| Warm start (median) | 1,133 ms | 1,132 ms | **1,092 ms** | 2,096 ms |
| Avg FPS (median) | 2.60 | 3.13 | **3.31** | 3.33 |
| Median frame (ms) | 56.2 | 311.3 | 65.8 | 102.1 |
| p95 frame (ms) | 1,046 | 1,001 | 980 | 976 |
| Long frames > 50 ms | 12 | 17 | 14 | 15 |
| Draw calls | 2,217 | 2,673 | **100** | **100** |
| Triangles | 42,268¹ | 42,268¹ | 26,968 | 26,968 |
| JS heap (MB) | 42.6 | 54.2 | **26.3** | 29.8 |
| Engine JS payload (raw / gzip) | 9.72 MB / 2.13 MB | — | **2.91 MB / 0.75 MB** | — |

¹ Includes Babylon's extra sky-dome mesh and pipeline passes; shared GLB alone is 26,968.

**Relative (environment-valid) findings:** PlayCanvas shipped 3.3× less JavaScript,
started ~2× faster, issued ~22× fewer draw calls and used ~40% less JS heap for the same
scene. FPS under a CPU rasterizer is not a device-valid comparison and no winner is
claimed from it.

## Mobile compatibility

- WebGL2-first policy implemented in both apps (per task requirement). WebGPU detected
  at runtime only, never assumed on low-end devices.
- **Redmi A1: NOT TESTED.** No mobile browser on real hardware was tested.
- Documented environment finding: PlayCanvas 2.24.3's default multisampled backbuffer
  fails to present under headless Chromium + SwiftShader (reproduced with a bare camera
  clear; workaround = custom non-multisampled context). This is a real compatibility
  data point for software-rendered/low-end-class environments and should be re-verified
  on a real Redmi A1 before any decision.

## Resource consumption (same scene)

| | Babylon | PlayCanvas |
|---|---|---|
| GLB | 912,772 B (shared) | 912,772 B (shared) |
| Engine JS raw | 9,722,374 B | 2,913,647 B |
| Engine JS gzip | ~2.13 MB | ~0.75 MB |
| Runtime JS heap | 42.6–54.2 MB | 26.3–29.8 MB |

## Technical risks

- **Babylon**: large core bundle (~9.7 MB raw) — matters on Android Go data plans;
  heavy pipeline stack can be trimmed via tree-shaking later.
- **PlayCanvas**: engine-only (non-editor) workflow is documented but less used; the
  SwiftShader presentation bug needs verification on real low-end devices; flat-sky
  fallback used here pending a working skybox path.
- **Wonderland**: closed source, royalty above $120k/yr, editor-dependent workflow that
  cannot run in CI/AI-automation pipelines at all — a structural risk for an AI-driven
  development workflow.

## Missing tests (explicit)

1. No physical device tests (Redmi A1 or any handheld) — all rows marked NOT TESTED.
2. No WebGPU measurement on any platform.
3. Wonderland was never executed (no editor availability) — zero measured data.
4. Touch interaction tested only via pointer-event automation, not human touch.
5. Long-session memory/stability (>8 s windows) not measured.
6. Visual comparison done on a software rasterizer — repeat on real GPU.

## Final recommendation

### **NO FINAL WINNER.**

Reasons:
1. The only FPS/frame data available is from a software rasterizer — by the task's own
   rule, electing a winner on it would violate the honesty requirement.
2. Wonderland has no measured data at all.
3. No physical Redmi A1 / Android device data exists.

**Evidence-based preliminary lean (non-binding, for planning only):** PlayCanvas led
consistently on measurable resource metrics for the identical scene (payload −70%,
draw calls −95%, heap −40%, cold start −55%), both licenses are permissive (Apache-2.0 /
MIT), and both engines completed the same interactive feature set here. Babylon led on
presentation robustness in the software-renderer environment (sky dome + full pipeline
presented where PlayCanvas needed a workaround).

**To reach a final decision, the minimum missing evidence is:**
- A repeat of this exact benchmark on the physical Redmi A1 (WebGL2 profile), 3+ reps.
- A Wonderland run from the desktop editor on one real device.
- A real-GPU visual quality pass at the shared camera positions.

## Weighted evaluation (transparent scoring, evidence-limited)

| Criterion | Weight | Babylon | PlayCanvas | Wonderland | Basis |
|---|---|---|---|---|---|
| Visual realism | 30% | 8 | 8 | n/a | Same assets; software-rasterizer screenshots |
| Mobile performance | 25% | 3 | 3 | n/a | NO DEVICE DATA — scored only on resource metrics |
| Web compatibility | 15% | 9 | 7 | 5 | Babylon presented everywhere incl. SwiftShader; PC needed context workaround; Wonderland unverified |
| Dev & AI-coding workflow | 15% | 9 | 8 | 3 | Code-only verified for both; Wonderland needs desktop editor (cannot automate) |
| Licensing & long-term cost | 10% | 10 | 10 | 6 | Apache-2.0 / MIT / royalty model |
| Maintainability | 5% | 9 | 8 | 4 | Open source vs closed toolchain |
| **Weighted total** | | **7.6** | **7.0** | — | NOT a final verdict (see "NO FINAL WINNER") |

Wonderland is excluded from totals because it has zero executed evidence — awarding it a
number would be fabrication.

---

*All numbers in this report trace to `benchmark/results/benchmark_summary.json` and the
per-run files in `benchmark/results/raw/`. Nothing was estimated or invented; every gap
is labelled NOT TESTED.*

---

## Addendum — RUN-30 (2026-12-31): no winner, no changed conditions

- All three engines remain candidates. **No final winner is declared** — the weighted
  evaluation above is unchanged and remains based on automated-browser and
  headless/simulated evidence only; physical Android testing (Redmi A1) has not occurred.
- The new adaptive graphics direction from specification v1.7 (Low/Balanced/High, LOD/HLOD,
  region streaming, memory budgets, controlled quality reduction) is documented in
  `docs/ADAPTIVE_GRAPHICS_SPEC.md` as a shared plan that will apply equally to all three
  engines. Comparison conditions, assets and test conditions were NOT changed for any engine.
- Wonderland Engine access limitation (desktop editor required) remains documented in
  `docs/PHASE3_WONDERLAND_LIMITATION.md`; it was not bypassed and no simulated editor run
  was fabricated.
- Evidence classes are labeled on every result: AUTOMATED-BROWSER / HEADLESS-SIMULATED /
  PHYSICAL-DEVICE (not performed).
