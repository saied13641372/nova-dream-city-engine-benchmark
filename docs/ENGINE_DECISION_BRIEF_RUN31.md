# ENGINE DECISION BRIEF — RUN-31

**Date:** 2026-12-31 · **Repository:** `saied13641372/nova-dream-city-engine-benchmark`
**Purpose:** evidence-based RECOMMENDATION for the user's explicit engine decision. **No engine is selected,
integrated, or declared a winner by this document.** Per the RUN-31 plan, the user decides.

---

## 1. Decision criteria and evidence paths

| Criterion | Weight (guidance) | Evidence |
|---|---|---|
| Realistic visual potential | high (v1.7 §53.1) | `docs/PHASE7_VISUAL_COMPARISON.md`, `benchmark/screenshots/run31/*.png` |
| Low-end Android performance | high (Redmi A1 floor) | `benchmark/results/benchmark_summary_run31.json` (headless class, labeled) |
| Startup / time-to-interactive | medium | same |
| Frame pacing & draw-call load | high for mobile GPUs | same |
| Memory footprint | medium | same |
| Asset workflow (GLB, code-first, AI-coding) | medium | `engines/*` sources |
| Touch input | medium | run31 pages, interaction matrix |
| Offline/cache options | low (future) | repo structure (no CDN, vendored engines) |
| Developer workflow & maintainability | medium | `docs/PHASE1_TECHNICAL_RESEARCH.md` |
| Licensing / long-term cost | medium | `docs/PHASE1_TECHNICAL_RESEARCH.md`, `ENGINE_COMPARISON_REPORT.md` |

**Evidence confidence: LOW-TO-MODERATE for relative comparisons, ZERO for absolute device performance.**
Every rendering number is a SwiftShader (software rasterizer) measurement; the Redmi A1 has never been tested.

## 2. Comparison table (decision-relevant, environment-valid rows only)

| Criterion | Babylon.js 9.33.0 | PlayCanvas 2.24.3 | Wonderland 1.6.1 |
|---|---|---|---|
| Engine JS payload (raw / shared GLB) | 9.73 MB / 0.91 MB | **2.92 MB** / 0.91 MB | unknown (editor pipeline) |
| Cold start (median of 3 profiles) | 617–833 ms | **325–352 ms** | not tested |
| Warm reload | 185–277 ms | **115–123 ms** | not tested |
| Draw calls (same scene) | 3,892–5,939 | **27–96** | not tested |
| JS heap (median across profiles) | 51–61 MB | **29.8–42.6 MB** | not tested |
| Adaptive prototype (profiles+LOD+auto) | implemented, verified | implemented, verified | documented only |
| Selection on tap | verified 9/9 | verified 9/9 (fallback hit-test; no native pick in engine-only build) | not tested |
| Sky rendering in this environment | full gradient dome | flat horizon (SwiftShader presentation limitation, documented) | not tested |
| License | Apache-2.0 | MIT | proprietary, 10% royalty above $120k/yr |
| Editor required | no | no (engine-only verified) | **yes — desktop GUI, mandatory** |
| Suitability for AI-driven code workflow | strong | strong | structurally poor (cannot automate) |

## 3. Separate conclusions (as required)

- **Best visual potential:** Babylon.js — the only engine that rendered the full gradient sky dome + ACES + bloom +
  MSAA stack in this environment; the same assets render comparably in PlayCanvas (flat-sky fallback under
  SwiftShader). On real GPUs the PlayCanvas sky issue may not reproduce — unverified.
- **Best low-end mobile *signals*:** PlayCanvas — consistent leads on payload (−70%), cold start (−50%),
  draw calls (−95%), heap (−20–45%) for the identical scene. These are the metrics most predictive of low-end
  GPU/CPU behaviour, but they were NOT measured on any GPU, and PlayCanvas's MSAA presentation bug under
  software rasterizers remains a real compatibility question mark that only the Redmi A1 test can answer.
- **Best overall engineering fit for an AI-driven, code-first workflow:** Babylon.js and PlayCanvas are close;
  PlayCanvas edges ahead on engine size and verified engine-only workflow; Babylon edges ahead on presentation
  robustness and richer built-in post-processing. Wonderland cannot fit an automated workflow at all (desktop
  editor mandatory), regardless of runtime quality.

## 4. Trade-offs and uncertainty (must-read before deciding)

1. **All speed numbers are software-rasterizer numbers.** They reliably rank payload/startup/draw-call/heap
   behaviour; they do NOT rank GPU frame rates on real devices.
2. **PlayCanvas draw-call advantage is the largest structural signal** (27–96 vs 3,892–5,939). If it holds on real
   hardware, it matters most for a weak-phone city. If Babylon's counts can be cut with instancing/merged meshes
   (planned v1.7 work), the gap narrows — unmeasured.
3. **Babylon visual stack worked everywhere tested;** PlayCanvas needed a non-multisampled context workaround and
   still lacks the gradient sky in this environment. Risk: unknown on real devices.
4. **Wonderland cannot be fairly compared** without a user-run desktop-editor session. Excluding it for lack of
   evidence is not the same as proving it worse.
5. **No Redmi A1 data exists.** Any claim of "runs well on weak phones" would be fabrication today.

## 5. Unresolved risks

- Real-GPU visual pass not performed (sky, tone mapping, aliasing).
- Babylon draw-call reduction (instancing/merging) unmeasured.
- PlayCanvas sky + MSAA behaviour on real Android GPUs unknown.
- Wonderland runtime quality unknown (blocked, not bypassed).
- Adaptive prototypes are prototype-class (no instancing, no streaming, no KTX2 yet).

## 6. Recommended next step (requires user approval — do not execute without it)

1. **User decision point (now):** approve one engine for the Instruction-6 vertical slice, **or** require more
   evidence first.
2. If more evidence is wanted first, the cheapest decisive step is the prepared **Redmi A1 device test**
   (`docs/DEVICE_TEST_PACKAGE_RUN31.md`) run by the user on their phone — it directly tests both executable
   candidates with the same pages that were benchmarked.
3. After a decision, Instruction 6 (vertical slice) begins **only in the approved engine**, in this same
   independent repository, still with no deployment and no APK/AAB.

**This brief stops at the recommendation. The engine choice belongs to the user.**
