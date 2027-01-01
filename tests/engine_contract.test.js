import test from "node:test";
import assert from "node:assert/strict";
import { EngineAdapter } from "../game/engine/EngineAdapter.js";
import { BabylonAdapter } from "../game/engine/BabylonAdapter.js";
import { PlayCanvasAdapter } from "../game/engine/PlayCanvasAdapter.js";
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
