# PHASE 4 — GRAPHICS PROFILES

Both profiles are implemented as **UI-selectable buttons** in every engine page and are
driven by the same `shared-assets/scene.json` spec, so the comparison is like-for-like.

## A. REALISTIC PROFILE (default on load)

| Setting | Value |
|---|---|
| Materials | Full PBR from the shared GLB (base color textures, per-material roughness/metallic) |
| Shadow map | 2048 (PCF filtering in Babylon; PCF3 in PlayCanvas) |
| Pixel ratio | Native device pixel ratio |
| Anti-aliasing | Babylon: MSAA ×4 via DefaultRenderingPipeline + FXAA; PlayCanvas: WebGL2 context AA (engine-internal MSAA on hardware, context-level here) |
| Tone mapping | ACES |
| Bloom | Babylon: on (threshold 0.92, weight 0.18); PlayCanvas: off (post pipeline not used in the verified configuration) |
| Lighting | Directional sun (intensity 2.6) + hemisphere ambient (sky/ground from scene.json) |
| Sky | Gradient sky dome (Babylon DynamicTexture dome); flat horizon clear color in the PlayCanvas build (documented SwiftShader limitation, see PHASE3 notes) |
| Nothing is silently reduced | If an engine cannot provide a feature, it is recorded in the report instead of being quietly disabled |

## B. MOBILE PROFILE

| Setting | Value |
|---|---|
| Shadow map | 1024 |
| Shadow filter | Cheaper filter (exponential shadow map in Babylon; DEPTH shadow type in PlayCanvas) |
| Render resolution | Pixel ratio capped at 1.5 (`hardwareScaling` in Babylon, `maxPixelRatio` in PlayCanvas) |
| Post-processing | None (no bloom) |
| Tone mapping | Neutral/standard (no ACES filmic curve cost) |
| Geometry | Same shared GLB (identical scene is mandatory; geometry reduction would break comparability) |
| Background rendering | Camera-only single directional shadow; no extra lights in the mobile profile |

Measured results for both profiles are in `docs/PHASE5_BENCHMARK_RESULTS.md`.

---

## RUN-30 note (2026-12-31) — no changes to comparison conditions

The two profiles above (REALISTIC / MOBILE) remain exactly as implemented and measured in
RUN-28, so engine comparison conditions are unchanged. The NEW adaptive graphics direction
from specification v1.7 (Low / Balanced / High, LOD/HLOD, streaming, memory budgets,
controlled quality reduction, Redmi A1 targets) is specified separately in
[`ADAPTIVE_GRAPHICS_SPEC.md`](ADAPTIVE_GRAPHICS_SPEC.md) as planning for the next prototype
generation. Nothing there is implemented or measured yet; the Low-profile 30 FPS target is
a target only and has not been verified on any physical device.
