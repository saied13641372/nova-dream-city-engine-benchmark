# FAIR THREE-ENGINE COMPARISON MATRIX — RUN-33

**Date:** 2026-12-31
**Repository:** `saied13641372/nova-dream-city-engine-benchmark`
**Purpose:** compare Babylon.js 9.33.0, PlayCanvas 2.24.3, and Wonderland Engine 1.6.1 using the same scene requirements and measurement definitions wherever possible.
**No ranking and no final engine selection.** Missing or incomparable evidence is labeled, not used to invent a winner.

## Evidence labels

| Label | Meaning |
|---|---|
| **A** | Verified by actual execution. Headless browser/SwiftShader unless explicitly noted as physical device. |
| **B** | Verified by source-code inspection. |
| **C** | Documented but not independently verified. |
| **D** | Blocked or unavailable. |
| **E** | Requires physical Redmi A1 testing. |

A row may combine labels when different parts have different evidence. **A headless result is not a device result.** Any A row still needs E before a Redmi A1 claim is made.

## Matrix

| Criterion | Babylon.js 9.33.0 | PlayCanvas 2.24.3 | Wonderland Engine 1.6.1 |
|---|---|---|---|
| **Realistic visual quality potential** | **A (headless) + E** — rendered shared scene, gradient sky dome, ACES/bloom/MSAA stack; screenshots exist; visual content not independently inspected by this auditor. Real-GPU visual pass not performed. | **A (headless) + E** — rendered shared scene; flat horizon clear color under SwiftShader (documented presentation limitation); screenshots exist; real-GPU/sky behavior unverified. | **D** — no runtime/page/screenshot; visual quality unknown. |
| **Mobile performance (headless)** | **A (headless) + E** — 18-run evidence; cold start 617–833 ms, low FPS under SwiftShader; not device-representative. | **A (headless) + E** — 18-run evidence; cold start 325–352 ms; not device-representative. | **D** — no execution. |
| **Low-end device compatibility** | **A (headless) + E** — Low profile implemented and run headlessly; Redmi A1 not tested. | **A (headless) + E** — Low profile implemented and run headlessly; Redmi A1 not tested. | **D** — no runnable build; no device compatibility evidence. |
| **Memory efficiency** | **A (headless) + E** — JS heap 51–61 MB in headless runs; GPU texture memory unavailable; device memory untested. | **A (headless) + E** — JS heap 29.8–42.6 MB in headless runs; GPU texture memory unavailable; device memory untested. | **D** — no runtime/memory data. |
| **Asset streaming and loading** | **B + E** — single shared GLB; `loadMs`/asset transfer measured; no region streaming, priority loading, or unloading implemented. | **B + E** — single shared GLB; asset load/transfer measured; no region streaming or unloading implemented. | **D** — no runtime or load test; editor packaging would be required. |
| **LOD support** | **A (prototype) + B (limitations) + E** — runtime vegetation proxies at 35/55/`Infinity`, native Babylon LOD levels; 36 proxies; triangle scaling observed. Not production LOD/HLOD. | **A (prototype) + B (limitations) + E** — runtime vegetation proxies with per-frame distance switching; 36 proxies; triangle scaling observed. Manual switch because engine-only build lacks native LOD API. Not production LOD/HLOD. | **D** — no LOD runtime or measurement. |
| **Development complexity** | **B / C** — code-first engine-only workflow, vendored engine, local harness; production build/tooling not evaluated. | **B / C** — engine-only workflow, vendored engine, local harness; production build/tooling not evaluated. | **B / C + D** — prepared import project, but desktop editor is mandatory; no automated/headless path. |
| **Offline deployment possibilities** | **B + E** — local vendored engine/GLB, no CDN at runtime; offline phone deployment not tested. | **B + E** — local vendored engine/GLB, no CDN at runtime; offline phone deployment not tested. | **B / C + D** — editor packaging could produce offline runtime, but no build/test exists. |
| **Browser compatibility** | **B + E** — WebGL2/modern browser assumptions; no broad browser/device matrix. | **B + E** — WebGL2/engine-only path; custom non-multisampled context workaround; no broad browser/device matrix. | **D** — no runtime/browser test; editor packaging required. |
| **Scalability for a large open-world city** | **B / C + E** — single GLB, no region streaming/instancing/HLOD/occlusion culling; prototype LOD only; future work documented. | **B / C + E** — single GLB, no region streaming/instancing/HLOD/occlusion culling; prototype LOD only; future work documented. | **D** — no runtime or scalability evidence. |

## Decision-relevant observations (not a ranking)

- Babylon showed a richer headless visual stack (gradient sky, ACES/bloom/MSAA) and native LOD levels, but higher JavaScript payload and draw calls in these runs.
- PlayCanvas showed lower JavaScript payload, draw calls, and JS heap in headless runs, with a verified selection fallback; it used a flat horizon under SwiftShader and a non-multisampled context workaround, and its engine-only build lacks native LOD.
- Wonderland has zero executed evidence. It cannot be fairly compared on performance, memory, visual quality, or scalability from this repository.
- All numeric headless results are software-rasterizer measurements, not Redmi A1 results. They are useful for relative architecture/payload/draw-call signals, not absolute device performance.

## Evidence paths

- Headless RUN-31 results: `benchmark/results/benchmark_summary_run31.json`, `benchmark/results/raw_run31/*.json`.
- RUN-33 validation: `benchmark/results/run33_evidence_validation.json`.
- Adaptive details: `docs/ADAPTIVE_GRAPHICS_VALIDATION_RUN33.md`.
- Wonderland blocker: `docs/WONDERLAND_BLOCKER_RUN33.md`.
- Device package: `docs/REDMI_A1_TEST_PACKAGE_RUN33.md`; results template: `docs/REDMI_A1_RESULTS_TEMPLATE_RUN33.md`.
- Historical comparison: `docs/ENGINE_COMPARISON_REPORT_RUN31.md`, `docs/ENGINE_TEST_MATRIX_RUN31.md`.

**Stop condition:** this matrix does not select an engine. The user must decide, and physical device evidence remains outstanding.