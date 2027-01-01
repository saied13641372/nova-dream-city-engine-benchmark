const CACHE_NAME = "nova-dream-city-web-v2";
const SHELL = [
  "game/index.html",
  "game/engine-demo.html",
  "game/styles.css",
  "game/game.js",
  "game/core/EventBus.js",
  "game/core/GameState.js",
  "game/core/CitySystem.js",
  "game/core/CityWorld.js",
  "game/core/CharacterSystem.js",
  "game/core/ProgressionSystem.js",
  "game/core/SaveSystem.js",
  "game/core/Systems.js",
  "game/core/WorldSystems.js",
  "game/core/MissionSystem.js",
  "game/core/GraphicsSystem.js",
  "game/core/AssetManager.js",
  "game/core/ErrorRecovery.js",
  "game/core/catalog.js",
  "game/engine/EngineAdapter.js",
  "game/engine/EngineRegistry.js",
  "game/engine/BabylonAdapter.js",
  "game/engine/BabylonCityBuilder.js",
  "game/engine/PlayCanvasAdapter.js",
  "game/engine/PlayCanvasCityBuilder.js",
  "game/engine/WonderlandAdapter.js",
];

self.addEventListener("install", event => {
  const scope = self.registration.scope;
  event.waitUntil(caches.open(CACHE_NAME)
    .then(cache => cache.addAll(SHELL.map(path => new URL(path, scope).href)))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith("nova-dream-city-") && key !== CACHE_NAME).map(key => caches.delete(key)),
  )).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL(self.registration.scope).pathname;
  const relativePath = url.pathname.startsWith(scopePath) ? url.pathname.slice(scopePath.length) : "";
  const allowed = relativePath.startsWith("game/")
    || relativePath.startsWith("engines/babylon/vendor/")
    || relativePath.startsWith("engines/playcanvas/vendor/")
    || relativePath === "shared-assets/scene.json"
    || relativePath === "shared-assets/models/dream-city.glb";
  if (!allowed) return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache => {
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch {
      return new Response("Offline asset unavailable. Connect once and retry.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
  }));
});
