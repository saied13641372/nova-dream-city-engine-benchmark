# PHASE 7 — VISUAL QUALITY REVIEW (real screenshots from running scenes)

All screenshots below were captured from the **actual running scenes** (headless
Chromium/SwiftShader) at the shared initial orbit camera position from
`shared-assets/scene.json` — same camera, same GLB, same lighting spec.

| File | Engine | Profile |
|---|---|---|
| `benchmark/screenshots/babylon_realistic.png` | Babylon.js 9.33.0 | Realistic |
| `benchmark/screenshots/babylon_mobile.png` | Babylon.js 9.33.0 | Mobile |
| `benchmark/screenshots/playcanvas_realistic.png` | PlayCanvas 2.24.3 | Realistic |
| `benchmark/screenshots/playcanvas_mobile.png` | PlayCanvas 2.24.3 | Mobile |
| `benchmark/screenshots/babylon_realistic_headless.png` | Babylon.js | Realistic (early dev capture) |

Wonderland Engine: **NO SCREENSHOT — not rendered** (desktop editor unavailable; see
`docs/PHASE3_WONDERLAND_LIMITATION.md`). No visual claims are made for Wonderland.

## Objective observations (same scene, same camera)

### Material realism
- Both engines render the same PBR materials from the shared GLB (base color textures +
  roughness/metallic factors). Facade window grids, roof tiles, grass, road markings and
  foliage textures all display in both.
- Babylon's ACES tone mapping gives slightly deeper, more contrasted shading; PlayCanvas
  (ACES enabled in the realistic profile) renders slightly flatter under this lighting rig.

### Texture clarity
- Identical texture files and resolutions are used (embedded in the GLB), so per-texel
  sharpness is the same by construction. Differences seen are filtering/AA differences only.

### Shadow quality
- **Babylon**: building and tree shadows clearly visible on the terrain (PCF, 2048 map).
- **PlayCanvas**: directional shadows visible (PCF3, 2048 map) with comparable softness.
- Shadow coverage matches the sun direction from scene.json in both engines.

### Lighting consistency
- Sun direction/intensity/color and hemisphere ambient come from `scene.json` in both.
  Brightness balance differs slightly with tone mapping and ambient handling (PlayCanvas
  uses ambient + faint counter-light to approximate the hemisphere light).

### Vegetation appearance
- Trees/bushes render in both; Babylon shows slightly stronger shadow-to-foliage contact
  because casters were restricted to discrete objects (terrain never self-shadows).

### Building detail
- Window grids visible on all walls in both engines. Roofs render with tile texture in
  both. Doors render as separate slabs in both.

### Vehicle detail
- The red vehicle (body + 4 wheels, wheel axle along Z) is visible on the road in both
  engines at the same start position, moving with the same speed/bounds spec.

### Scene depth / aliasing / artifacts
- Babylon uses MSAA ×4 + FXAA → slightly cleaner edges at distance.
- PlayCanvas (context-level AA here) shows mild aliasing on thin geometry at 1280×720
  under SwiftShader.
- Known artifact observed in BOTH: the road surface shows a strong specular sheen at
  grazing angles (roughness 0.88, metallic 0 — likely a hemi-light/specular interaction in
  both engines' PBR). Noted as an asset tuning item, not an engine defect.

## Verdict on visual comparison

No meaningful realism gap between Babylon and PlayCanvas with the same asset package in
this environment. Fine-grained quality judgement (tone mapping nuance, shadow softness)
should be repeated on a real GPU before any design decision.
