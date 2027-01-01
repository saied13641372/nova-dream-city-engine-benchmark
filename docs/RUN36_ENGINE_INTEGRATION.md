# RUN-36 — Three-engine integration contract

## Candidate policy

No final engine is selected. The three candidate versions and original benchmark source
remain separate:

| Candidate | Existing runtime source | RUN-36 adapter | Execution status |
|---|---|---|---|
| Babylon.js 9.33.0 | `engines/babylon/vendor/babylon.js`, `babylonjs.loaders.min.js` | `game/engine/BabylonAdapter.js` | Adapter code implemented; actual browser renderer not run in RUN-36 |
| PlayCanvas Engine 2.24.3 | `engines/playcanvas/vendor/playcanvas.min.js` | `game/engine/PlayCanvasAdapter.js` | Adapter code implemented; actual browser renderer not run in RUN-36 |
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

Both executable adapters resolve the same `shared-assets/scene.json` and
`shared-assets/models/dream-city.glb`, use the locally vendored engine versions and load
only the selected candidate's runtime script. Scene objects are never rendered by more
than one engine at once. The benchmark routes `engines/<candidate>/index.html` remain
independent from the game route `game/index.html?engine=<candidate>`.

## Verification boundary

`tests/engine_contract.test.js` checks method shape and shared failure/lifecycle behavior;
it does not prove that a vendor engine can initialize or render. No Chromium executable,
Playwright/Puppeteer package, Android emulator, physical Redmi A1 or Wonderland Editor
runtime was available. Engine startup, identical visual result, real camera interaction,
asset unloading and GPU memory are therefore **NOT TESTED** in RUN-36.

Wonderland's common methods intentionally return unsupported/no-render status or produce
a specific runtime-missing error; a template is not treated as a working adapter.
