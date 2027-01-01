import test from "node:test";
import assert from "node:assert/strict";
import { AssetManager } from "../game/core/AssetManager.js";

test("asset manager reports progress and reuses the versioned cache", async () => {
  const entries = new Map();
  const cache = {
    async match(key) { return entries.get(key)?.clone() || undefined; },
    async put(key, response) { entries.set(key, response.clone()); },
  };
  let networkRequests = 0;
  const assets = new AssetManager({
    cacheStorage: { async open() { return cache; } },
    fetcher: async () => {
      networkRequests += 1;
      return new Response(new Uint8Array([10, 20, 30]), { headers: { "content-length": "3" } });
    },
  });
  let lastProgress;
  assets.addEventListener("assetprogress", event => { lastProgress = event.detail; });

  assert.deepEqual([...new Uint8Array(await assets.arrayBuffer("http://localhost/data.bin"))], [10, 20, 30]);
  await assets.arrayBuffer("http://localhost/data.bin");
  assert.equal(networkRequests, 1);
  assert.equal(lastProgress.cached, true);
  assert.equal(assets.loadedBytes, 3);
});

test("asset manager blocks remote assets", async () => {
  const assets = new AssetManager({ cacheStorage: null, fetcher: async () => { throw new Error("must not fetch"); } });
  await assert.rejects(assets.response("https://other.example/asset.glb"), /Cross-origin/);
});
