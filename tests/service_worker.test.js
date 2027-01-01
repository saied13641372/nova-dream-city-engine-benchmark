import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

test("service worker precache follows its local deployment scope", async () => {
  const handlers = new Map();
  const added = [];
  const cache = {
    async addAll(urls) { added.push(...urls); },
    async match() { return undefined; },
    async put() {},
  };
  const context = {
    URL,
    Promise,
    Response,
    fetch: async () => new Response("asset"),
    caches: {
      async open() { return cache; },
      async keys() { return []; },
      async delete() { return true; },
    },
    self: {
      location: { origin: "https://appassets.androidplatform.net" },
      registration: { scope: "https://appassets.androidplatform.net/assets/" },
      clients: { claim: async () => {} },
      skipWaiting: async () => {},
      addEventListener(name, listener) { handlers.set(name, listener); },
    },
  };
  vm.runInNewContext(fs.readFileSync(new URL("../service-worker.js", import.meta.url), "utf8"), context);
  let install;
  handlers.get("install")({ waitUntil(promise) { install = promise; } });
  await install;
  assert.ok(added.includes("https://appassets.androidplatform.net/assets/game/index.html"));
  assert.ok(added.includes("https://appassets.androidplatform.net/assets/game/engine-demo.html"));
  assert.ok(added.includes("https://appassets.androidplatform.net/assets/game/core/CityWorld.js"));
  assert.ok(added.includes("https://appassets.androidplatform.net/assets/game/engine/BabylonCityBuilder.js"));
  assert.ok(added.includes("https://appassets.androidplatform.net/assets/game/engine/PlayCanvasCityBuilder.js"));
});

test("service worker ignores requests outside the same-origin game allowlist", () => {
  const handlers = new Map();
  const context = {
    URL, Promise, Response, fetch,
    caches: { async open() { return { async match() {}, async put() {} }; } },
    self: {
      location: { origin: "https://game.example" },
      registration: { scope: "https://game.example/" },
      addEventListener(name, listener) { handlers.set(name, listener); },
    },
  };
  vm.runInNewContext(fs.readFileSync(new URL("../service-worker.js", import.meta.url), "utf8"), context);
  let responseRequested = false;
  handlers.get("fetch")({
    request: { method: "GET", url: "https://other.example/secret" },
    respondWith() { responseRequested = true; },
  });
  assert.equal(responseRequested, false);
});
