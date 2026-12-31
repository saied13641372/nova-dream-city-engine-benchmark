# ADAPTIVE GRAPHICS VALIDATION — RUN-33

**Date:** 2026-12-31
**Repository:** `saied13641372/nova-dream-city-engine-benchmark`
**Scope:** inspect and validate the RUN-31 adaptive prototype in Babylon.js and PlayCanvas.
**Status:** Prototype only. Headless execution evidence exists; **physical Redmi A1 testing has not occurred**.

Evidence labels used below:

- **A** — verified by actual execution (headless browser/SwiftShader unless stated).
- **B** — verified by source-code inspection.
- **C** — documented but not independently verified.
- **D** — blocked or unavailable.
- **E** — requires physical Redmi A1 testing.

---

## 1. Implementation inspected

| File | Relevant implementation |
|---|---|
| `shared-assets/scene.json` | Low/Balanced/High budgets, LOD distances, adaptive thresholds, prototype LOD spec |
| `engines/babylon/run31.js` | Profile application, native LOD levels, adaptive hysteresis, diagnostics |
| `engines/playcanvas/run31.js` | Profile application, manual distance-based LOD, adaptive hysteresis, diagnostics |
| `scripts/run_benchmark_run31.js` | Headless harness; RUN-33 v2 adds isolated 8 s sampling and timestamped events |
| `benchmark/results/benchmark_summary_run31.json` | Adaptive demo results for both engines |

Both engines implement the same profile names and order: `low`, `balanced`, `high`.

### Profile behavior in code

- **Low:** shadow map 512, Babylon exponential shadow map / PlayCanvas shadow depth with shadows disabled, bloom off, Babylon MSAA samples 1 / FXAA off, PlayCanvas pixel ratio 1.0, LOD distance 35.
- **Balanced:** shadow map 1024, PCF/depth, bloom off, Babylon MSAA 1 / FXAA on, PlayCanvas pixel ratio capped at 1.5, LOD distance 55.
- **High:** shadow map 2048, PCF/depth, bloom on, Babylon MSAA 4 / FXAA on, PlayCanvas native pixel ratio, LOD distance `Infinity` (full meshes).
- Both call `engine.resize()` / `app.applyCanvasResolution()` after profile changes.
- Both expose an `Auto` button and a manual profile button row.
- Both maintain a switch log and HUD banner with reason.

### Adaptive hysteresis logic

Both pages implement:

- 4 s sampling windows (`sample_window_s: 4.0`).
- 6 s no-switch grace (`no_switch_before_s: 6.0`).
- Drop after 3 consecutive bad windows (`drop_after_consecutive_bad_windows: 3`).
- Raise after 4 consecutive good windows (`raise_after_consecutive_good_windows: 4`).
- One profile level per switch.
- p95 frame time compared with the active profile budget and a 15% tolerance band.
- Reset counters after a switch.
- Switch entries include timestamp, from/to profile, p95, and reason.
- HUD banner announces the switch for 6 s.

### Dynamic LOD

- Babylon creates runtime low-poly proxies for tree foliage/trunks and bushes and registers them as native Babylon LOD levels at 35/55/`Infinity`.
- PlayCanvas creates equivalent proxy entities and toggles full/proxy entity visibility by camera distance each frame because its engine-only build lacks a native LOD API.
- Both report `lodProxies` and `lodActive` in diagnostics.

---

## 2. Execution evidence

The committed headless results contain:

- 18 profile runs: 2 engines × 3 profiles × 3 reps.
- All 18 report `ready: true`, selection success, and GLB transfer size `913072`.
- 2 adaptive auto-mode demos (one per engine).
- Each demo shows exactly one controlled downgrade:
  - Babylon: `balanced → low`, reason `"budget exceeded ×3"`, p95 at switch `791.6 ms`, p95 after `650.5 ms`.
  - PlayCanvas: `balanced → low`, reason `"budget exceeded ×3"`, p95 at switch `100 ms`, p95 after `765.1 ms`.

These are headless SwiftShader results, not device results.

### Important limitation: existing results were not window-isolated

The committed RUN-31 results were produced by harness v1. That version:

- waited 12 s per run (`SAMPLE_SECONDS * 500` three times), not 8 s;
- did not reset the page frame-time buffer before the sustained wait;
- therefore the reported stats include frames from page load, camera drag, interaction, and the sustained wait, not only an isolated 8 s window.

RUN-33 harness v2 and the page `resetStats()`/`frameCount()` hooks are intended to isolate an 8 s window and record frame counts. However:

- Playwright is not installed in this environment, so v2 was **not executed**.
- The existing 18 raw files do not contain `harness_version`, `sample_window_ms`, or timestamped console/request events.
- The existing results remain useful as historical headless evidence, but they should not be described as isolated-window results.

RUN-33 validation (`benchmark/results/run33_evidence_validation.json`) confirms all 18 files are structurally present and consistent with the merged summary, while explicitly flagging the missing v2 metadata.

---

## 3. Feature validation table

| Capability | Code evidence | Execution evidence | Label | Remaining gap |
|---|---|---|---|---|
| Manual Low / Balanced / High selection | Profile buttons call `applyProfile` in both pages | 18 headless runs across all profiles | **A (headless) + E** | No physical-device verification |
| Auto mode entry | `pAuto` sets `autoMode = true` and resets counters | 2 adaptive demos ran in Auto | **A (headless) + E** | No device test; Auto requires manual press |
| Hysteresis / no rapid oscillation | 3 bad / 4 good windows, 6 s grace, one level per switch | One controlled downgrade per engine; no oscillation observed in the short demo | **A (headless) + E** | Long-run raise/oscillation behavior not demonstrated |
| Downgrade path | p95 > budget × 1.15 for 3 windows drops one level | One `balanced → low` switch per engine with reason logged | **A (headless) + E** | No device stress test |
| Raise path | p95 < budget × 0.7 for 4 windows raises one level | Not observed in either short demo | **C / D for observed raise; B for code** | Need a longer or scripted high-load run to observe a raise |
| Dynamic LOD — Babylon | Native LOD levels at 35/55/`Infinity` | Triangles/draw calls change across profiles; 36 proxies reported | **A (prototype) + E** | Prototype only, not production LOD/HLOD |
| Dynamic LOD — PlayCanvas | Per-frame distance toggle of full/proxy entities | Triangles/draw calls change across profiles; 36 proxies reported | **A (prototype) + E** | Manual distance switch, not native LOD |
| Draw distance | `lodDist` 35/55/`Infinity` in both pages | Triangle-count scaling in headless summary | **A (headless) + E** | No visual popping/popping-distance validation |
| Texture quality settings | `scene.json` defines `texture_anisotropy` per profile | Engine pages do not read/apply `texture_anisotropy`; no KTX2/BasisU compression or explicit mipmap control | **B (absence by source inspection) + E** | Texture anisotropy/compression/mipmap work remains |
| Memory-sensitive asset loading | Single shared GLB; no streaming/unloading code | No streaming/unloading evidence; all runs use one GLB | **B / C + E** | Region streaming, memory budgets, unloading remain unimplemented |
| Resolution/scaling | Babylon hardware scaling; PlayCanvas max pixel ratio / canvas resolution | Headless runs at 1280×720, deviceScaleFactor 1 | **A (headless) + E** | No device DPI/scaling test |
| Shadow quality | 512/1024/2048 maps; PCF or depth; Babylon low uses exponential shadow map | Headless runs complete; no GPU shadow-memory measurement | **A (headless) + B (texture/GPU memory unavailable) + E** | GPU texture memory not measurable in harness |
| Lighting/tone mapping/bloom | ACES/standard, bloom on/off per profile | Headless runs complete; visual capture exists | **A (headless) + E** | No real-GPU visual pass |
| Device capability detection | No explicit capability probe; Auto is manual | 2 headless demos started only after Auto was clicked | **B / C + E** | First-load automatic capability selection not implemented |
| Fallback when a feature is unsupported | No explicit feature fallback; WebGL2 is required | Headless Chromium/WebGL2 only | **B / C + D/E** | Need documented fallback/error state for unsupported devices |
| Temperature sensing | No temperature API read; frame-time signals only | Source inspection confirms no temperature call | **B** | Device thermal/battery behavior not measured |

---

## 4. What is verified vs. not verified

### Verified by actual execution (headless)

- Both pages render and report readiness across Low/Balanced/High in 18 runs.
- Selection works in all 18 runs.
- Adaptive Auto mode produced one controlled downgrade per engine in short demos.
- LOD proxy counts are 36 and triangle/draw-call values change with profiles.
- The harness records the expected metrics and writes structured raw data.

### Verified by source inspection

- The adaptive thresholds and one-level-per-switch logic match `scene.json`.
- `texture_anisotropy` is defined in the spec but not applied by either page.
- There is no streaming, unloading, memory-budget enforcement, occlusion culling, HLOD, or device-capability probe.
- No temperature API is read.
- The pages require WebGL2; no explicit fallback path exists.

### Documented but not independently verified

- The 30 FPS Low-profile target on Redmi A1.
- Any claim that auto mode will raise quality back up after a sustained stable period on real hardware.
- Any claim that the prototype scales to a large open-world city.
- Any physical-device latency, thermals, battery, or memory behavior.

### Blocked or unavailable

- Physical Redmi A1 testing.
- GPU texture-memory measurement (no supported browser API in the harness).
- Real-GPU/WebGPU rendering measurements.
- Wonderland adaptive behavior (no runnable Wonderland build).

---

## 5. RUN-33 code/harness changes

- Added `resetStats()` and `frameCount()` to both `window.__bench` objects.
- Added a UI diagnostics line for p95 frame time, long-frame count, and asset-import load time.
- Updated `scripts/run_benchmark_run31.js` to v2:
  - isolated 8 s sampling window using 4 equal ticks;
  - calls `resetStats()` before the window;
  - records `harness_version`, `sample_window_ms`, `frameSamples`, timestamped console events, timestamped failed-request events, and error counts;
  - records metadata in adaptive demo results.
- Added `scripts/validate_run31_evidence.js` and `benchmark/results/run33_evidence_validation.json`.
- These changes are future-run/UI improvements. The existing 18 result files remain v1 historical data and were not overwritten.

---

## 6. Recommended next steps

1. Run the v2 harness with Playwright installed on a machine that has it, for at least one Babylon and one PlayCanvas profile, and compare isolated-window metrics with the historical v1 results.
2. Add a scripted long-run Auto test that can observe a raise transition and repeated switch behavior.
3. Add a device-capability probe and an explicit unsupported-feature fallback/error state if the specification requires first-load automatic selection.
4. Implement or explicitly defer texture anisotropy/compression/mipmaps, memory budgets/unloading, streaming, and occlusion culling/HLOD.
5. Run the RUN-33 Redmi A1 phone-first package on the actual device before making any device-performance claim.
6. Keep all device results labeled `PHYSICAL-DEVICE` and separate from headless SwiftShader results.