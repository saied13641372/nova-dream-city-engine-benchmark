# NOVA DREAM CITY — Engine Decision Dossier

**Decision status: NO ENGINE SELECTED.** This document compares candidates and records a
non-binding recommendation. Only the user can approve the engine for Part 2. It does not
authorize implementation.

> **RUN-38 Part 1 clarification:** the user authorized non-production comparison adapters
> for all three candidates. Those adapters are not a final engine choice or approval for
> production, Android packaging, or integration into another project. See the
> [RUN-38 implementation report](./RUN38_PART1_IMPLEMENTATION_REPORT.md) for verified
> source status and the Wonderland runtime blocker.

**Evidence cutoff:** 2027-01-01. Existing benchmark measurements are RUN-28/RUN-31,
Babylon.js 9.33.0 and PlayCanvas 2.24.3. Wonderland Engine 1.6.1 is prepared but has no
executed result. No engine versions were changed in this audit.

## 1. Evidence quality and limitations

- RUN-31 executed both Babylon and PlayCanvas in headless Chromium 143 using SwiftShader,
  a CPU software rasterizer. The result is valid for that test environment, not for
  absolute or relative FPS on Android hardware.
- All 18 RUN-31 raw profile records were checked against the merged summary for readiness
  and cold-start medians. Each has a ready scene, but the raw records contain failed
  requests; PlayCanvas High also records one console error. Do not summarize the runs as
  error-free.
- The PlayCanvas Balanced screenshot's diagnostics panel displays `draws 0`, while the
  matching raw records report 72 draw calls. This counter discrepancy is unresolved and
  weakens confidence in draw-call comparisons until independently revalidated.
- The physical Redmi A1, human touch, Android browser, and real-GPU visual path remain
  **NOT TESTED**. RUN-35 ZIP/HTTP/checksum success is package integrity evidence only.
- Engine tests use one small GLB. They do not test a 48-plot city, interiors, physics
  gameplay, streaming, save data, a long session, or district unload/reload.
- No additional browser benchmark was run for Part 1: Playwright, Puppeteer, and a local
  Chromium executable are unavailable in the current environment. There is no attached
  handset.

## 2. Evidence-based comparison

| Criterion | Babylon.js 9.33.0 | PlayCanvas 2.24.3 | Wonderland Engine 1.6.1 |
|---|---|---|---|
| **Realistic visual potential** | Strong observed baseline: same PBR scene, gradient sky, ACES, bloom and MSAA path rendered in the recorded software environment | Strong potential and same shared materials/shadows; RUN-31 uses a flat horizon in SwiftShader after custom sky presentation failed there | Unknown: no runtime or screenshot was produced |
| **WebGL2 / Android** | WebGL2 code path tested in desktop headless Chromium; Android compatibility unverified | WebGL2-only engine path tested in desktop headless Chromium; custom non-MSAA context needed for SwiftShader; Android compatibility unverified | WebGL2 capability is documented; Android run unverified |
| **Low-end resource signals** | 9.73 MB raw engine JS; harness-reported per-profile draw calls 3,892–5,939; JS heap 51–61 MB | 2.92 MB raw engine JS; harness-reported per-profile draw calls 27–96 (HUD counter discrepancy); JS heap 29.8–42.6 MB | Runtime payload, draw calls, heap, and FPS unknown |
| **Cold start / readiness** | RUN-31 medians 617–833 ms across profiles | RUN-31 medians 325–352 ms across profiles | Not measured |
| **FPS / frame stability** | ~2.0–3.2 FPS in this deliberately CPU-bound environment; not device evidence | ~2.8–4.2 FPS in this CPU-bound environment; not device evidence | Not measured |
| **Memory** | JS heap only; GPU texture memory unavailable | JS heap only; GPU texture memory unavailable | Not measured |
| **Touch/camera** | Orbit/walk and selection implemented; 9/9 automated selection checks, no human device touch | Orbit/walk and screen-space selection fallback implemented; 9/9 automated selection checks, no human device touch | No implemented/tested page |
| **Physics / vehicle** | Current vehicle behavior is kinematic prototype motion, not a physics simulation. Havok is an optional documented integration, not present in this benchmark | Current vehicle behavior is kinematic prototype motion, not a physics simulation. Ammo integration is documented, not present in this benchmark | A reference vehicle script exists only; runtime physics not built/tested |
| **GLB/GLTF workflow** | First-class loader; loader is a separate vendored file | First-class engine container import; engine-only workflow works in this benchmark | Import is editor-based and repackaged by the desktop editor |
| **Large-world streaming / offline** | No district streaming or service-worker cache exists; local vendoring works | No district streaming or service-worker cache exists; local vendoring works | Offline runtime is possible after editor packaging; packaging is unverified here |
| **Development workflow** | Code-first, no editor required; TypeScript-first ecosystem; relatively large vendored runtime | Code-first engine-only path tested; comparatively small vendor payload; editor is optional | Editor-centric; mandatory desktop GUI blocks authoring in the available environment |
| **Engine license/cost** | Vendored engine license is Apache-2.0; no runtime royalty | Vendored engine license is MIT; no runtime royalty | Proprietary Standard license: official pricing page states free up to $120,000 annual revenue across Wonderland projects, then 10% royalty; enterprise/seated licensing requires vendor contact |

Sources: [`ENGINE_COMPARISON_REPORT_RUN31.md`](./ENGINE_COMPARISON_REPORT_RUN31.md),
[`ENGINE_TEST_MATRIX_RUN31.md`](./ENGINE_TEST_MATRIX_RUN31.md), raw data under
`benchmark/results/raw_run31/`, vendored license files, and the official
[Wonderland pricing page](https://wonderlandengine.com/pricing/). The pricing page was
checked on 2027-01-01; confirm terms directly before any future adoption.

### Resource measurements by profile (SwiftShader; not Android results)

| Measurement | Babylon Low/Balanced/High | PlayCanvas Low/Balanced/High |
|---|---:|---:|
| Cold load median (ms) | 646 / 833 / 617 | 352 / 325 / 342 |
| Draw calls | 5,939 / 5,093 / 3,892 | 27 / 72 / 96 |
| JS heap (MB) | 61.0 / 51.0 / 54.2 | 40.1 / 29.8 / 42.6 |
| Raw engine JS transfer (bytes) | 9,731,130 | 2,922,324 |
| Shared GLB (bytes on disk) | 912,772 | 912,772 |

Treat the payload and draw-call gaps as strong reasons to test PlayCanvas first on the
Redmi A1, not proof that it runs faster there. FPS/p95 figures under SwiftShader are
unsuitable for choosing a mobile winner. Babylon's draw-call counter includes engine
pipeline/shadow behavior, so product-scene batching must be measured rather than inferred.

## 3. Separate recommendations

1. **Best visual potential (low-confidence, feature-based recommendation): Babylon.js.**
   Its recorded path provides the richer demonstrated sky and post-processing stack;
   PlayCanvas used a flat horizon for the SwiftShader-safe benchmark path. The inspected
   screenshots still show a simple, stylized benchmark scene, not production-city art, and
   do not establish an ultimate visual winner. On a real Android GPU, PlayCanvas may render
   its full sky successfully; that has not been checked.
2. **Best low-end Android performance signals: PlayCanvas, provisionally.** Its smaller
   payload and lower measured JS heap justify prioritizing its physical-device test. The
   raw harness also reports fewer draw calls, but the screenshot's zero-draw HUD value
   conflicts with those records and must be reconciled. No candidate has demonstrated
   acceptable Redmi A1 frame rate, heat, battery, memory, or long-session stability.
3. **Best overall engineering fit (non-binding): PlayCanvas, narrowly, for the proposed
   code-first, low-download, low-end-web target.** It offers the smaller vendor payload,
   lower measured JS heap, MIT engine licensing, and an engine-only workflow that can be
   used here. The draw-call evidence is provisional pending counter reconciliation.
   Babylon remains a close alternative when rendering breadth, documentation, or its
   observed visual path is more important. This is a recommendation for user review, **not
   a selected engine and not approval to start Part 2**.

Wonderland remains an untested candidate, not a demonstrated inferior engine. Its
desktop-editor dependency makes it impractical in this environment today; license terms
and an editor-built test would need review before it could be recommended.

## 4. Additional evidence needed for a defensible final choice

1. Run the exact RUN-35 Babylon and PlayCanvas pages on the physical Redmi A1 in Chrome.
   Record device/OS/browser, cold and warm scene-ready time, Low/Balanced/High FPS and
   p50/p95 frame times, console/visible errors, screenshots of actual 3D rendering, and
   at least three comparable repetitions.
2. Test touch by hand: orbit vs tap selection, pinch/zoom, Walk/Drive controls, accidental
   taps, browser background/return, crash/recovery. Include a sustained session and battery
   and surface-temperature observations. The browser does not expose a trustworthy device
   temperature or GPU-texture measurement; mark those unavailable rather than guessing.
3. Repeat the visual comparison on a real GPU using the same camera and assets; inspect
   sky, shadows, material quality, thin-edge aliasing, and artifact behavior.
4. If Wonderland remains in the decision set, the user must have legitimate access to a
   desktop with the editor and authorize that test. Build/measure it only through the
   supported editor workflow; do not bypass account or license requirements.
5. Before production scope, test representative modular buildings, collision/physics,
   8×6 map rendering, asset formats, and district load/unload. These tests follow—not
   precede—the explicit engine approval gate unless the user asks for a non-production
   comparative prototype.

## 5. Approval gate

**Selected engine: NONE.** The overall recommendation above does not select it. The user
must explicitly name and approve Babylon.js, PlayCanvas, or Wonderland Engine (or request
more evidence) before any engine-specific game implementation. No APK/AAB, deployment,
publishing, paid service, or cross-project integration is authorized.
