# PHASE 5 — PERFORMANCE BENCHMARK RESULTS (actual measurements)

## Test environment (fully disclosed)

| Item | Value |
|---|---|
| Execution environment | Headless Linux CLI sandbox (no display server) |
| Browser | Headless Chromium 143.0.7499.4 (Playwright 1.57) |
| Graphics backend | **SwiftShader — SOFTWARE rasterizer** (verified via `UNMASKED_RENDERER_WEBGL`: "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device …))") |
| WebGL2 | Available |
| WebGPU | `navigator.gpu` is present in this desktop Chrome build. **WebGPU rendering was NOT used and NOT measured; no WebGPU performance claim is made** |
| Viewport | 1280×720, deviceScaleFactor 1 |
| Repetitions | **3 per engine per profile** (cold start, warm start, 8 s sampling window each) |
| Shared scene | `shared-assets/models/dream-city.glb` — identical bytes for all engines (912,772 bytes, 26,968 unique triangles, 55 nodes) |

**CRITICAL HONESTY NOTE:** SwiftShader renders on CPU, not on a GPU. These FPS and frame
time numbers are real measurements of THIS environment only. They can NOT be read as
device performance. No physical device — **including the Redmi A1 — was tested; all
device rows are NOT TESTED.**

## Shared payload (identical for both engines)

| Item | Raw bytes | Gzip bytes (local measurement) |
|---|---|---|
| `dream-city.glb` | 912,772 | ~570 KB (GLB is PNG-compressed) |
| Engine JS (Babylon core 9.33.0 + GLTF loaders) | 9,722,374 | 2,132,484 |
| Engine JS (PlayCanvas 2.24.3 minified) | 2,913,647 | 752,588 |

Textures are embedded inside the GLB; no external CDN requests occur at runtime.

## Cold / warm start (medians of 3 reps)

| Engine | Cold start (median) | Warm start (median) |
|---|---|---|
| Babylon.js 9.33.0 | 663 ms | 1,133 ms |
| PlayCanvas 2.24.3 | 302 ms | 1,092 ms |

## Runtime (8 s sampling window, SwiftShader — NOT device-representative)

| Metric | Babylon realistic | Babylon mobile | PlayCanvas realistic | PlayCanvas mobile |
|---|---|---|---|---|
| Avg FPS (median of reps) | 2.60 | 3.13 | 3.31 | 3.33 |
| Median frame time (ms) | 56.2 | 311.3 | 65.8 | 102.1 |
| 95th percentile frame (ms) | 1,046 | 1,001 | 980 | 976 |
| Long frames > 50 ms | 12 | 17 | 14 | 15 |
| Draw calls | 2,217 | 2,673 | 100 | 100 |
| Triangles rendered | 42,268¹ | 42,268¹ | 26,968 | 26,968 |
| Active mesh instances | 53 | 53 | 55 | 55 |
| JS heap (MB) | 42.6 | 54.2 | 26.3 | 29.8 |

¹ Babylon's counter includes its extra gradient sky-dome mesh and full pipeline passes;
the shared GLB alone is 26,968 triangles in both engines.

## Errors / failed requests

- Babylon: 0 console errors, 0 failed requests in all 12 runs.
- PlayCanvas: 0 console errors, 0 failed requests in all 12 runs.

## Raw data

- `benchmark/results/benchmark_summary.json` — full summary.
- `benchmark/results/raw/<engine>_<profile>_rep<N>.json` — every individual repetition.
- Reproduction: `scripts/serve.sh` then `node scripts/run_benchmark.js`.

## Physical device testing status

| Device | Status |
|---|---|
| Desktop headless Chromium + SwiftShader | **TESTED** (this document) |
| Redmi A1 (Android Go) | **NOT TESTED** |
| Any Android mobile browser | **NOT TESTED** |
| WebGPU backend (any device) | **NOT TESTED** |
