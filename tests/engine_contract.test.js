import test from "node:test";
import assert from "node:assert/strict";
import { AssetManager } from "../game/core/AssetManager.js";
import { EngineAdapter } from "../game/engine/EngineAdapter.js";
import { BabylonAdapter } from "../game/engine/BabylonAdapter.js";
import { PlayCanvasAdapter } from "../game/engine/PlayCanvasAdapter.js";
import { PlayCanvasCityBuilder } from "../game/engine/PlayCanvasCityBuilder.js";
import { WonderlandAdapter } from "../game/engine/WonderlandAdapter.js";

const CONTRACT = [
  "start", "loadAsset", "setCamera", "interact", "setProfile", "moveTo", "enterProperty", "leaveProperty",
  "previewStructure", "clearPreview", "placeStructure", "pause", "resume",
  "diagnostics", "destroy",
];

test("all engine candidates expose the same lifecycle contract", () => {
  for (const adapterClass of [BabylonAdapter, PlayCanvasAdapter, WonderlandAdapter]) {
    for (const method of CONTRACT) assert.equal(typeof adapterClass.prototype[method], "function", `${adapterClass.name}.${method}`);
  }
});

test("shared adapter reports engine-specific startup failures and cleanup", async () => {
  const reported = [];
  const game = { errors: { report: (...values) => reported.push(values) } };
  const assets = new EventTarget();
  class FailingAdapter extends EngineAdapter {
    async initializeScene() { throw new Error("runtime missing"); }
    setCamera() { return false; }
    interact() { return false; }
    setProfile() { return false; }
  }
  const adapter = new FailingAdapter({ id: "test-engine", canvas: {}, game, assets });
  await assert.rejects(adapter.start(), /runtime missing/);
  assert.equal(adapter.state, "error");
  assert.equal(reported[0][1].engine, "test-engine");
  await adapter.destroy();
  assert.equal(adapter.state, "destroyed");
});

test("PlayCanvas city builder keeps the app canvas for pointer lifecycle", () => {
  const canvas = {};
  const builder = new PlayCanvasCityBuilder({ graphicsDevice: { canvas } }, {}, {});
  assert.equal(builder.canvas, canvas);
});

test("Babylon graphics profiles use the adapter's runtime reference", () => {
  const originalWindow = globalThis.window;
  globalThis.window = { devicePixelRatio: 1 };
  try {
    const adapter = Object.create(BabylonAdapter.prototype);
    adapter.engine = { setHardwareScalingLevel() {} };
    adapter.game = { graphics: { profile: () => ({
      pixelRatio: 1.5,
      shadows: true,
      shadowMapSize: 1024,
      postProcessing: false,
    }) } };
    adapter.B = { ShadowGenerator: class { addShadowCaster() {} } };
    adapter.sun = {};
    adapter.meshes = [];
    assert.equal(adapter.setProfile("balanced"), true);
    assert.ok(adapter.shadowGenerator instanceof adapter.B.ShadowGenerator);
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});

test("runtime script downloads report progress and are injected only once", async () => {
  const originalDocument = globalThis.document;
  const originalLocation = globalThis.location;
  const scripts = [];
  let fetches = 0;
  globalThis.location = { href: "http://localhost/game/index.html" };
  globalThis.document = {
    baseURI: "http://localhost/game/index.html",
    createElement: () => ({}),
    head: {
      appendChild(script) {
        scripts.push(script);
        setTimeout(() => script.onload(), 0);
      },
    },
  };
  try {
    const assets = new AssetManager({
      cacheStorage: null,
      fetcher: async () => {
        fetches += 1;
        return new Response(new Uint8Array([1, 2, 3]), { headers: { "content-length": "3" } });
      },
    });
    const progress = [];
    const adapter = new EngineAdapter({
      id: "test-engine", canvas: {}, game: {}, assets,
      onProgress: event => progress.push(event),
    });
    await adapter.loadScript("../../engines/test/runtime.js");
    await adapter.loadScript("../../engines/test/runtime.js");
    assert.equal(fetches, 1);
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].src.startsWith("blob:"), true);
    assert.ok(progress.some(event => event.stage === "assets" && event.loaded === 3));
    assets.dispose();
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
    if (originalLocation === undefined) delete globalThis.location;
    else globalThis.location = originalLocation;
  }
});
