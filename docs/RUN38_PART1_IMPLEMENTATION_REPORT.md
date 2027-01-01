# RUN-38 Part 1 — Implementation Report

## Scope and result

This delivery continues the independent NOVA DREAM CITY prototype. It does not begin
Android WebView integration or Part 2, and does not select a production engine. No APK/AAB,
Android package, deployment, or publication was created.

The request named `docs/GAMEPLAY_COMPLETION_REPORT.md`; that file is absent. The actual
RUN-37 report, `docs/RUN37_GAMEPLAY_COMPLETION_REPORT.md`, and the other requested RUN-37
reports were inspected, along with the master architecture, world design, engine decision,
README, game modules, engine adapters, service worker, shared scene data and asset paths.
The actual implementation is partial prototype code; its documentation is not treated as
proof of rendering or device compatibility.

## Implemented in RUN-38

- Fixed `PlayCanvasCityBuilder` to obtain the canvas from its app graphics device before
  registering pointer listeners.
- Fixed Babylon graphics-profile setup to use the runtime instance stored by the adapter,
  rather than unresolved global `BABYLON` references.
- Routed vendored runtime-script fetches through the same-origin `AssetManager`, so
  first-load byte progress and versioned caching cover the engine files. Runtime scripts
  are injected from a temporary Blob URL, released after execution, and deduplicated by
  absolute URL. This path is unit-tested with a stub DOM, not a real browser.
- Added a Persian RTL entry screen that appears after the renderer reports ready. The
  player can enter the city, choose among the three candidates, or open the independent
  engine test page. Wonderland is selectable but clearly states that its Editor export is
  missing; selecting it exposes the existing actionable runtime error rather than a fake
  scene.
- Updated architecture and world documents to distinguish the RUN-37 playable prototype
  from the unimplemented production game, and clarified that the benchmark GLB is not the
  procedural 48-plot game city.

## Engine and asset status

| Candidate | Source/runtime status in this repository | RUN-38 result |
|---|---|---|
| Babylon.js 9.33.0 | Vendored Apache-2.0 runtime, adapter, and procedural city builder | Startup path remains available; profile global-reference bug fixed. No browser/WebGL render was verified. |
| PlayCanvas Engine 2.24.3 | Vendored MIT runtime, adapter, and separate procedural city builder | Pointer-event initialization bug fixed. No browser/WebGL render was verified. |
| Wonderland Engine 1.6.1 | Import-project source and reference script only; no Editor-exported runtime bundle | Not integrated as a renderer. The official Editor packaging step and runtime artifacts remain a blocker; authentication/licensing was not bypassed. |

The game adapters use `shared-assets/scene.json` for common scene parameters and
`game/core/CityWorld.js` for the procedural Founders District data. The historical
`shared-assets/models/dream-city.glb` belongs to the smaller benchmark scene; the game
builders do not load it. Equivalent visual content across engines is therefore not
independently established.

The Wonderland repository contains an import-project descriptor and JavaScript component,
but no runtime JavaScript/WASM/data bundle. The official `@wonderlandengine/api` package
is an API package, not a substitute for the Editor-generated runtime. The official
workflow requires the Editor export and WebGL2-capable browser. Its proprietary licensing
terms remain subject to direct review before adoption. See
[`engines/wonderland/README.md`](../engines/wonderland/README.md) and the official
[quickstart](https://wonderlandengine.com/tutorials/quickstart/),
[package](https://www.npmjs.com/package/@wonderlandengine/api), and
[pricing](https://wonderlandengine.com/pricing/) references.

## Source changes

- `game/engine/PlayCanvasCityBuilder.js`
- `game/engine/BabylonAdapter.js`
- `game/engine/EngineAdapter.js`
- `game/index.html`
- `game/styles.css`
- `game/game.js`
- `tests/engine_contract.test.js`
- `README.md`
- `docs/MASTER_GAME_ARCHITECTURE.md`
- `docs/WORLD_DESIGN_MASTER.md`
- `docs/ENGINE_FINAL_DECISION.md`
- `docs/RUN38_PART1_IMPLEMENTATION_REPORT.md`
- `docs/RUN38_PART1_TEST_RESULTS.md`
- `docs/RUN38_PART1_REMAINING_BLOCKERS.md`

The pre-existing local modification to `docs/ENGINE_DECISION_BRIEF_RUN31.md` is unrelated
and was deliberately not included.

## Boundaries

- The game remains standalone in this repository.
- No changes were made to Android shell sources; no WebView integration or Part 2 work was
  started.
- No production engine was selected.
- No physical Redmi A1 test, Android emulator test, or browser rendering test is claimed.
- No package/deployment/build workflow, paid service, credential, or external project was
  used.

The exact automated and HTTP smoke-test outcomes are recorded in
[`RUN38_PART1_TEST_RESULTS.md`](./RUN38_PART1_TEST_RESULTS.md); unresolved work is listed
in [`RUN38_PART1_REMAINING_BLOCKERS.md`](./RUN38_PART1_REMAINING_BLOCKERS.md).
