# RUN-36 — Three-engine integration contract

## Candidate policy

No final engine is selected. The three candidate versions and original benchmark source
remain separate:

| Candidate | Existing runtime source | RUN-36 adapter | Execution status |
|---|---|---|---|
| Babylon.js 9.33.0 | `engines/babylon/vendor/babylon.js` | `game/engine/BabylonAdapter.js`, `BabylonCityBuilder.js` | Procedural renderer source added in RUN-37; not browser-run |
| PlayCanvas Engine 2.24.3 | `engines/playcanvas/vendor/playcanvas.min.js` | `game/engine/PlayCanvasAdapter.js`, `PlayCanvasCityBuilder.js` | Procedural renderer source added in RUN-37; not browser-run |
| Wonderland Engine 1.6.1 | `engines/wonderland/nova-benchmark.wlp.json`, `engines/wonderland/js/city-vehicle.js` | `game/engine/WonderlandAdapter.js` | Kept as a candidate; cannot initialize without the legitimate Editor-exported runtime, which is absent |

Vendor versions are consumed from the existing checked-in files. No installation,
version update, authentication or licensing bypass was attempted. Original benchmark
pages, result data, assets and licensing notices remain in place.

## Common `EngineAdapter` contract

`game/engine/EngineAdapter.js` establishes:

- `start()` and engine-specific `initializeScene()`;
- `loadAsset(url)` via the shared same-origin `AssetManager`;
- `setCamera(camera)` and `interact(target)`;
- `setProfile(profile)`;
- `pause()` / `resume()`;
- `diagnostics()` for load duration, sampled frame time/FPS, available heap signal and
  engine error list;
- `destroy()` / engine-specific `cleanup()`.

`EngineRegistry` constructs isolated adapters on one canvas, destroys the previous
candidate before switching, records failure and exposes common lifecycle/diagnostics.
Failure state stays visible and offers retry/alternate Babylon or PlayCanvas selection.

## Shared assets and isolation

Both game adapters resolve the same `shared-assets/scene.json` and
`game/core/CityWorld.js`; independent builders generate comparable low-poly Founders
District geometry from that shared specification. Only one runtime is active on the game
canvas. The original benchmark routes still load their shared GLB and remain unchanged.
The game route is `game/index.html?engine=<candidate>`.

## Verification boundary

`tests/engine_contract.test.js` checks method shape and shared failure/lifecycle behavior;
it does not prove that a vendor engine can initialize or render. No browser executable or
Playwright/Puppeteer package was available for RUN-37. Engine startup, visual equivalence,
camera/object interaction, cleanup and GPU memory are therefore **NOT TESTED**.

Wonderland's common methods intentionally return unsupported/no-render status or produce
a specific runtime-missing error; a template is not treated as a working adapter.
