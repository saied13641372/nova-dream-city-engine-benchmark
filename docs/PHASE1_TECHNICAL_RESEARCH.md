# PHASE 1 — TECHNICAL RESEARCH: Babylon.js vs PlayCanvas vs Wonderland Engine

Date of research: 2026-12-30. Sources: official documentation sites, official GitHub
repositories, official npm registry listings, official pricing pages. All URLs listed
at the bottom. No paid services were used.

---

## 1. Babylon.js

| Item | Finding |
|---|---|
| Official engine version researched | **9.33.0** (released 2026-10-29); current stable major line 9.x |
| License | **Apache-2.0** (full patent grant; keep NOTICE file). Free, no paid tier, no royalties |
| WebGL support | WebGL 1.0 / WebGL 2.0 transparent support since v3.0; WebGL2 is the default target |
| WebGPU support | Full support since 5.0 (2022); core shaders rewritten in native WGSL in 2024. Backward compatible with WebGL; engine choice is made at init (`WebGPUEngine` async init vs `Engine`) |
| Android browser compatibility | Runs in any Android browser with WebGL2 (Chrome, Firefox, Samsung Internet). No native app needed |
| Asset import formats | .glTF 2.0 / .GLB (first-class), .obj, .stl, Babylon .babylon, Gaussian splat formats (PLY, .splat, SPZ, SOG) |
| JS / TS integration | TypeScript-first; UMD bundle (`babylonjs`) and tree-shakeable ES6 packages (`@babylonjs/*`) |
| Physics | Multiple pluggable physics engines (Havok WASM official, Ammo, Cannon, Oimo) |
| Animation | Full animation system (skeletons, morph targets, animation groups, blending) |
| Editor requirements | **No editor required.** Code-only workflow is fully supported (playground optional) |
| Build / runtime dependencies | Zero runtime dependencies; single UMD file can be vendored. Loaders are a separate optional file |
| Offline / local asset support | Full — everything can be served locally, no CDN required |
| Known limitations | Large core bundle (the unminified UMD is ~8.8 MB); minified+gzip ≈ 1.9 MB for core. WebGPU init must be async. Shadow quality on low-end GPUs must be tuned manually |

## 2. PlayCanvas (Engine)

| Item | Finding |
|---|---|
| Official engine version researched | **2.24.3** (engine); current stable major line 2.x |
| License | Engine: **MIT** (fully open source, commercial use free). The hosted PlayCanvas *Editor* is a separate SaaS product with free and paid organization plans, but the engine itself needs no account |
| WebGL support | WebGL2 primary, WebGL1 fallback removed in 2.x line (WebGL2 required) |
| WebGPU support | Full production WebGPU support including compute shaders; WebGL2 maintained side-by-side |
| Android browser compatibility | WebGL2-capable Android browsers (Chrome, Samsung Internet, Firefox). Targeted heavily at mobile web games |
| Asset import formats | .glTF 2.0 / .GLB (first-class), plus proprietary editor asset pipeline (when using the Editor) |
| JS / TS integration | JavaScript engine API; official TypeScript declaration file (`playcanvas.d.ts`); React and Web-Component wrappers published |
| Physics | `playcanvas/ammojs` integration (open source WASM physics) |
| Animation | Skeleton animation, blend trees, glTF animation import |
| Editor requirements | **No editor required** for engine-only workflow (`npm create playcanvas`). The Editor is optional and cloud-hosted |
| Build / runtime dependencies | Zero runtime dependencies; single-file UMD/ESM build can be vendored (`build/playcanvas.min.js`) |
| Offline / local asset support | Full — engine file + assets served locally |
| Known limitations | WebGL2-only (no WebGL1 fallback in 2.x). Editor-hosted features (cloud build, publishing) are SaaS-tied, but not needed here. Docs sometimes assume Editor workflow |

## 3. Wonderland Engine

| Item | Finding |
|---|---|
| Official engine version researched | **1.6.1** (2026; 1.6.0 introduced meshlets + SSAO, 1.5.0 introduced full-parity WebGPU backend) |
| License | **Proprietary, royalty-based.** Free to use (including commercial) while annual Wonderland-based revenue ≤ 120,000 USD; 10% royalty above that. NOT open source — runtime and editor are closed |
| WebGL support | WebGL2 required (runtime is WebGL2-based) |
| WebGPU support | WebGPU rendering backend with full feature parity since 1.5.0 |
| Android browser compatibility | Runs in WebGL2 Android browsers; WebXR supported on capable devices |
| Asset import formats | .glTF / .GLB, .obj, images; assets are imported **through the desktop editor** and repacked into an optimized proprietary runtime bundle |
| JS / TS integration | JavaScript component API (`@wonderlandengine/api`); TypeScript supported |
| Physics | Built-in physx-based physics component suite |
| Animation | Skeletal animation, morph targets via editor import pipeline |
| Editor requirements | **Desktop editor is mandatory.** Scenes are authored in the Wonderland Editor (Windows/macOS/Linux desktop app). The editor generates the optimized runtime (`wonderland-runtime.js` + `.bin`). There is no fully headless, code-only scene-authoring path |
| Build / runtime dependencies | Editor-built runtime bundle; component code in JS. Runtime itself is small and highly optimized |
| Offline / local asset support | Full after editor packaging |
| Known limitations (verified for this environment) | **The desktop editor cannot be operated in the current sandbox environment** (headless Linux CLI sandbox, no GUI). Therefore no Wonderland scene could be built or rendered here. Importable project files were prepared instead, and this limitation is documented honestly — no Wonderland runtime measurements are claimed |

## 4. Licensing comparison (summary)

| | Babylon.js | PlayCanvas Engine | Wonderland Engine |
|---|---|---|---|
| License | Apache-2.0 | MIT | Proprietary (royalty model) |
| Cost at 0 revenue | Free | Free | Free |
| Cost at high revenue | Free forever | Free forever | 10% royalty above $120k/yr |
| Open source | Yes | Yes | No (closed runtime + editor) |
| Attribution required | Keep NOTICE | Keep copyright notice | Per license agreement |
| Risk for NOVA DREAM CITY (zero-budget project) | None | None | Zero cost while revenue < $120k/yr, but closed-source dependency and royalty trigger on success |

## 5. WebGL2 / WebGPU decision for the target device

- The target low-end Android device class (e.g. Redmi A1) ships Android Go with a
  browser that reliably supports **WebGL2**, but WebGPU availability is NOT assumed.
- Per the task requirements: all three implementations are configured to prefer
  **WebGL2 first**; WebGPU is only detected at runtime and used when genuinely
  available. No WebGPU claim is made for any device that was not actually tested.
- Redmi A1 physical testing was NOT performed in this benchmark (see benchmark
  results — all measurements are from the actual environment described there, and
  Redmi A1 rows are marked **NOT TESTED**).

## 6. Sources actually consulted

- https://doc.babylonjs.com/setup/support/webGPU (WebGPU support page)
- https://doc.babylonjs.com/setup/support/webGL2 (WebGL2 support page)
- https://www.babylonjs.com/specifications (specifications)
- https://radiancefields.com/platforms/babylon-js (version/license summary, 9.33.0)
- https://playcanvas.com / https://playcanvas.com/products/engine (official site)
- https://github.com/playcanvas/engine (official repo, MIT)
- https://developer.playcanvas.com/user-manual/engine (engine manual)
- https://wonderlandengine.com/pricing (royalty license model)
- https://wonderlandengine.com/downloads (editor download / free-tier FAQ)
- https://wonderlandengine.com/getting-started/quick-start (editor packaging workflow, WebGL2)
- https://wonderlandengine.com/news/release-1.5.0 and release-1.6.1 (WebGPU backend, current version)
- https://unpkg.com/playcanvas@2.24.3/ (npm build listing, actual vendored file)
- Babylon.js and PlayCanvas LICENSE files vendored with the engine builds
