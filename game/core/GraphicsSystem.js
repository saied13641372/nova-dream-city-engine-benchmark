export const GRAPHICS_PROFILES = Object.freeze({
  low: Object.freeze({
    id: "low",
    labelFa: "کم‌مصرف",
    targetFps: 30,
    shadowMapSize: 512,
    shadows: false,
    antialias: false,
    postProcessing: false,
    bloom: false,
    pixelRatio: 1,
    lodDistance: 35,
    vegetationDensity: 0.55,
  }),
  balanced: Object.freeze({
    id: "balanced",
    labelFa: "متعادل",
    targetFps: 45,
    shadowMapSize: 1024,
    shadows: true,
    antialias: false,
    postProcessing: false,
    bloom: false,
    pixelRatio: 1.5,
    lodDistance: 55,
    vegetationDensity: 0.75,
  }),
  high: Object.freeze({
    id: "high",
    labelFa: "کیفیت بالا",
    targetFps: 60,
    shadowMapSize: 2048,
    shadows: true,
    antialias: true,
    postProcessing: true,
    bloom: true,
    pixelRatio: 2,
    lodDistance: 90,
    vegetationDensity: 1,
  }),
});

export class GraphicsSystem {
  constructor(state, bus, environment = globalThis) {
    this.state = state;
    this.bus = bus;
    this.environment = environment;
    this.profileId = state.settings?.profile || "low";
    if (!GRAPHICS_PROFILES[this.profileId]) this.profileId = "low";
    this.reasons = [];
    this.capabilities = this.detectCapabilities();
    this.profileCeiling = this.#profileCeiling(this.capabilities);
  }

  profile() { return GRAPHICS_PROFILES[this.profileId]; }

  detectCapabilities() {
    const nav = this.environment.navigator || {};
    const memoryGb = typeof nav.deviceMemory === "number" ? nav.deviceMemory : null;
    const cpuThreads = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : null;
    return {
      webgl2: this.environment.__novaWebgl2 === true,
      deviceMemoryGb: memoryGb,
      hardwareConcurrency: cpuThreads,
      lowMemoryHint: memoryGb !== null && memoryGb <= 2,
      temperatureApi: null,
      memoryApi: typeof this.environment.performance?.memory === "object" ? "limited" : null,
    };
  }

  #profileCeiling(capabilities) {
    if (capabilities.lowMemoryHint
      || (capabilities.hardwareConcurrency !== null && capabilities.hardwareConcurrency <= 4)) return "low";
    if (!capabilities.webgl2) return "balanced";
    if (capabilities.deviceMemoryGb >= 6 && capabilities.hardwareConcurrency >= 8) return "high";
    return "balanced";
  }

  setRuntimeCapabilities(capabilities) {
    this.capabilities = { ...this.capabilities, ...capabilities };
    this.profileCeiling = this.#profileCeiling(this.capabilities);
    return this.profileCeiling;
  }

  recommendForCapabilities(capabilities = this.detectCapabilities()) {
    if (capabilities.lowMemoryHint || (capabilities.hardwareConcurrency !== null && capabilities.hardwareConcurrency <= 4)) return "low";
    if (capabilities.webgl2 && capabilities.deviceMemoryGb >= 6 && capabilities.hardwareConcurrency >= 8) return "high";
    return "balanced";
  }

  setProfile(id, reason = "manual") {
    if (!GRAPHICS_PROFILES[id]) return false;
    if (this.profileId === id) return false;
    this.profileId = id;
    if (this.state.settings) this.state.settings.profile = id;
    this.reasons.push({ id, reason, at: Date.now() });
    this.bus.emit("graphicsProfileChanged", { id, reason, profile: this.profile() });
    return true;
  }

  sampleFrame(frameMs) {
    if (!Number.isFinite(frameMs) || frameMs <= 0) return null;
    return { frameMs, fps: 1000 / frameMs };
  }
}

export class AdaptiveGraphicsManager {
  constructor(graphics, { windowSize = 12, badWindows = 3, goodWindows = 4 } = {}) {
    this.graphics = graphics;
    this.windowSize = windowSize;
    this.badWindows = badWindows;
    this.goodWindows = goodWindows;
    this.samples = [];
    this.badCount = 0;
    this.goodCount = 0;
  }

  sample(frameMs) {
    const sample = this.graphics.sampleFrame(frameMs);
    if (!sample) return null;
    this.samples.push(sample);
    if (this.samples.length > this.windowSize) this.samples.shift();
    if (this.samples.length < this.windowSize) return null;

    const averageMs = this.samples.reduce((sum, s) => sum + s.frameMs, 0) / this.samples.length;
    const fps = 1000 / averageMs;
    const p95 = [...this.samples].map(s => s.frameMs).sort((a,b) => a-b)[Math.floor(this.samples.length * .95)];
    const current = this.graphics.profileId;
    const order = ["low", "balanced", "high"];
    const target = this.graphics.profile().targetFps;
    const bad = fps < target * .9 || p95 > 1000 / target * 1.5;
    const good = fps >= target * 1.05 && p95 <= 1000 / target * 1.15;

    if (bad) {
      this.badCount += 1; this.goodCount = 0;
      if (this.badCount >= this.badWindows) {
        this.badCount = 0;
        const next = order[Math.max(0, order.indexOf(current) - 1)];
        if (next !== current) {
          this.graphics.setProfile(next, `frame-window: fps=${fps.toFixed(1)}, p95=${p95.toFixed(1)}ms`);
          this.samples = [];
        }
      }
    } else if (good) {
      this.goodCount += 1; this.badCount = 0;
      if (this.goodCount >= this.goodWindows) {
        this.goodCount = 0;
        const next = order[Math.min(order.indexOf(this.graphics.profileCeiling), order.indexOf(current) + 1)];
        if (next !== current) {
          this.graphics.setProfile(next, `recovered-window: fps=${fps.toFixed(1)}, p95=${p95.toFixed(1)}ms`);
          this.samples = [];
        }
      }
    } else {
      this.badCount = 0; this.goodCount = 0;
    }
    return { fps, p95, profileId: this.graphics.profileId };
  }
}
