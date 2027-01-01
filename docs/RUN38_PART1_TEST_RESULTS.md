# RUN-38 Part 1 — Test Results

## Automated tests

Command:

```sh
npm test
```

Result: **passed — 19 tests, 0 failures** using Node.js's built-in test runner. The
existing game, asset-manager, service-worker and engine-contract tests ran. New focused
checks verify that:

- PlayCanvas city builder stores the app graphics-device canvas.
- Babylon Balanced profile creates its shadow generator through the adapter's engine
  reference without requiring a global `BABYLON`.
- Runtime script requests report downloaded-byte progress through `AssetManager` and a
  runtime is injected only once per absolute URL.

The runtime-script test uses a stubbed DOM and local in-memory response; it does not
execute Babylon.js or PlayCanvas in a browser.

Additional checks:

```sh
git diff --check
node --check game/game.js
node --check game/engine/EngineAdapter.js
node --check game/engine/BabylonAdapter.js
node --check game/engine/PlayCanvasCityBuilder.js
```

Result: all checks exited successfully.

## HTTP smoke tests

The local static server was started with `npm run serve`; requests were made with
`curl --fail --silent --show-error --output /dev/null --write-out ...`:

| Request | Expected evidence | Result |
|---|---|---|
| `GET /game/index.html` | Entry screen HTML served successfully | **200**, 4,295 bytes |
| `GET /game/game.js` | Game module served successfully | **200**, 38,927 bytes |
| `GET /game/engine-demo.html` | Candidate test route served successfully | **200**, 872 bytes |
| `GET /engines/babylon/vendor/babylon.js` | Vendored Babylon runtime served successfully | **200**, 8,828,829 bytes |
| `GET /engines/playcanvas/vendor/playcanvas.min.js` | Vendored PlayCanvas runtime served successfully | **200**, 2,898,446 bytes |
| `GET /shared-assets/scene.json` | Shared scene specification served successfully | **200**, 5,714 bytes |
| `GET /game/index.html?engine=<candidate>` | Babylon, PlayCanvas and Wonderland query routes | **200**, 4,295 bytes each |

The entry-screen and all three test-route link markers were also confirmed in the returned
HTML. JavaScript files under `game/` passed `node --check`. HTTP status or file delivery
establishes only static serving, **not** WebGL rendering.

## Not executed

- Browser-based visual/rendering or WebGL2 startup tests. No supported browser automation
  executable is available in this environment.
- Babylon.js or PlayCanvas interaction, frame-stability, heap/graphics-memory or cleanup
  tests in an actual browser.
- Wonderland runtime tests: the Editor-generated runtime files are absent.
- Offline browser reload/install tests; Node tests cover source behavior, not a real service
  worker lifecycle.
- Android emulator, WebView bridge, pause/resume, or physical Redmi A1 tests.

No FPS, memory, loading-time, thermal, battery, or device-compatibility result is claimed.
