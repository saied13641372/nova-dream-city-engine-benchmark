export class AssetManager extends EventTarget {
  constructor({ cacheName = "nova-dream-city-web-v1", cacheStorage = globalThis.caches, fetcher = globalThis.fetch } = {}) {
    super();
    this.cacheName = cacheName;
    this.cacheStorage = cacheStorage;
    this.fetcher = fetcher;
    this.inflight = new Map();
    this.objectUrls = new Set();
    this.loadedBytes = 0;
  }

  async response(url, { signal } = {}) {
    const pageUrl = globalThis.location?.href || "http://localhost/";
    const resolved = new URL(url, pageUrl);
    if (!["http:", "https:"].includes(resolved.protocol)) throw new Error(`Unsupported asset protocol: ${resolved.protocol}`);
    if (resolved.origin !== new URL(pageUrl).origin) throw new Error("Cross-origin game assets are not allowed");
    const key = resolved.href;
    if (this.inflight.has(key)) return this.inflight.get(key).then(response => response.clone());

    const pending = this.#fetchAndCache(resolved.href, signal);
    this.inflight.set(key, pending);
    try { return (await pending).clone(); }
    finally { this.inflight.delete(key); }
  }

  async #fetchAndCache(url, signal) {
    const cache = await this.#openCache();
    const cached = await cache?.match(url);
    if (cached) {
      this.dispatchEvent(new CustomEvent("assetprogress", { detail: { url, loaded: 1, total: 1, cached: true } }));
      return cached;
    }

    const response = await this.fetcher(url, { signal, cache: "no-cache" });
    if (!response.ok) throw new Error(`Asset request failed (${response.status}): ${url}`);
    const length = Number(response.headers.get("content-length")) || 0;
    let body;
    if (!response.body?.getReader) {
      body = await response.arrayBuffer();
      this.#progress(url, body.byteLength, length || body.byteLength, false);
    } else {
      const reader = response.body.getReader();
      const chunks = [];
      let loaded = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded += value.byteLength;
        this.#progress(url, loaded, length, false);
      }
      body = new Uint8Array(loaded);
      let offset = 0;
      for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
      body = body.buffer;
    }
    this.loadedBytes += body.byteLength;
    const stored = new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
    if (cache) {
      try { await cache.put(url, stored.clone()); }
      catch (error) {
        this.dispatchEvent(new CustomEvent("assetcacheerror", { detail: { url, error } }));
      }
    }
    return stored;
  }

  async #openCache() {
    if (!this.cacheStorage?.open) return null;
    try { return await this.cacheStorage.open(this.cacheName); }
    catch (error) {
      this.dispatchEvent(new CustomEvent("assetcacheerror", { detail: { error } }));
      return null;
    }
  }

  #progress(url, loaded, total, cached) {
    this.dispatchEvent(new CustomEvent("assetprogress", { detail: { url, loaded, total, cached } }));
  }

  async json(url, options) {
    const response = await this.response(url, options);
    return response.json();
  }

  async arrayBuffer(url, options) {
    const response = await this.response(url, options);
    return response.arrayBuffer();
  }

  async createObjectUrl(url, mimeType = "application/octet-stream", options) {
    const bytes = await this.arrayBuffer(url, options);
    const objectUrl = URL.createObjectURL(new Blob([bytes], { type: mimeType }));
    this.objectUrls.add(objectUrl);
    return objectUrl;
  }

  releaseObjectUrl(url) {
    if (!this.objectUrls.delete(url)) return false;
    URL.revokeObjectURL(url);
    return true;
  }

  async clearVersionedCache() {
    if (!this.cacheStorage?.delete) return false;
    return this.cacheStorage.delete(this.cacheName);
  }

  dispose() {
    for (const url of this.objectUrls) URL.revokeObjectURL(url);
    this.objectUrls.clear();
    this.inflight.clear();
  }
}
