const loadedRuntimeScripts = new Map();

export class EngineAdapter {
  constructor({ id, canvas, game, assets, onProgress = () => {} }) {
    this.id = id;
    this.canvas = canvas;
    this.game = game;
    this.assets = assets;
    this.onProgress = onProgress;
    this.state = "stopped";
    this.errors = [];
    this.frames = [];
    this.loadStartedAt = 0;
    this.loadMs = null;
    this.assetProgress = event => {
      this.onProgress({ stage: "assets", message: "آماده‌سازی دارایی‌ها", ...event.detail });
    };
    this.#attachAssetListener();
  }

  async start() {
    if (this.state === "running") return this;
    this.#attachAssetListener();
    this.state = "loading";
    this.loadStartedAt = performance.now();
    try {
      await this.initializeScene();
      this.loadMs = performance.now() - this.loadStartedAt;
      this.state = "running";
      return this;
    } catch (error) {
      this.state = "error";
      this.reportError(error, "start");
      throw error;
    }
  }

  async initializeScene() { throw new Error(`${this.id}: initializeScene is not implemented`); }
  async loadAsset(url, options) { return this.assets.response(url, options); }
  async loadScript(src) {
    const absolute = new URL(src, document.baseURI).href;
    if (loadedRuntimeScripts.has(absolute)) return loadedRuntimeScripts.get(absolute);
    const pending = this.assets.response(absolute).then(async response => {
      const sourceUrl = URL.createObjectURL(await response.blob());
      try {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = sourceUrl;
          script.onload = () => resolve();
          script.onerror = () => reject(new Error(`${this.id}: failed to execute runtime ${absolute}`));
          document.head.appendChild(script);
        });
      } finally {
        URL.revokeObjectURL(sourceUrl);
      }
    }).catch(error => {
      loadedRuntimeScripts.delete(absolute);
      throw new Error(`${this.id}: failed to load runtime ${absolute}: ${error.message}`);
    });
    loadedRuntimeScripts.set(absolute, pending);
    return pending;
  }
  setCamera(_camera) { throw new Error(`${this.id}: setCamera is not implemented`); }
  interact(_target) { throw new Error(`${this.id}: interact is not implemented`); }
  setProfile(_profile) { throw new Error(`${this.id}: setProfile is not implemented`); }
  moveTo(_target) { return false; }
  enterProperty(_property) { return false; }
  leaveProperty() { return false; }
  previewStructure(_kind, _plotId, _rotation) { return false; }
  clearPreview() {}
  placeStructure(_structure) { return false; }
  pause() { this.state = "paused"; }
  resume() { if (this.state === "paused") this.state = "running"; }
  async cleanup() {}

  #attachAssetListener() {
    if (this.assetListenerRegistered) return;
    this.assets.addEventListener("assetprogress", this.assetProgress);
    this.assetListenerRegistered = true;
  }

  runtimeCapabilities(webgl2) {
    return this.game.graphics.setRuntimeCapabilities({ webgl2: Boolean(webgl2) });
  }

  reportError(error, stage) {
    const entry = { engine: this.id, stage, message: error instanceof Error ? error.message : String(error), at: Date.now() };
    this.errors.push(entry);
    this.game.errors.report(error, { engine: this.id, stage });
    this.onProgress({ stage: "error", message: entry.message, error: entry });
    return entry;
  }

  diagnostics() {
    const values = this.frames.slice(-120).filter(Number.isFinite);
    const sorted = [...values].sort((a, b) => a - b);
    const averageMs = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
    return {
      engine: this.id,
      state: this.state,
      loadMs: this.loadMs,
      frameCount: values.length,
      averageFps: averageMs ? 1000 / averageMs : null,
      p50Ms: sorted.length ? sorted[Math.floor(sorted.length * .5)] : null,
      p95Ms: sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * .95))] : null,
      memory: typeof performance?.memory?.usedJSHeapSize === "number"
        ? { supported: true, usedHeapBytes: performance.memory.usedJSHeapSize }
        : { supported: false },
      errors: [...this.errors],
    };
  }

  async destroy() {
    if (this.state === "destroyed") return;
    this.state = "destroying";
    try {
      await this.cleanup();
      this.assets.removeEventListener("assetprogress", this.assetProgress);
      this.assetListenerRegistered = false;
    }
    finally { this.state = "destroyed"; }
  }
}
