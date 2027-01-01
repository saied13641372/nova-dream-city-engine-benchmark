import { EngineAdapter } from "./EngineAdapter.js";
import { PlayCanvasCityBuilder } from "./PlayCanvasCityBuilder.js";

const SCENE_URL = new URL("../../shared-assets/scene.json", import.meta.url).href;

export class PlayCanvasAdapter extends EngineAdapter {
  constructor(canvas, game, assets, onProgress) {
    super({ id: "playcanvas", canvas, game, assets, onProgress });
    this.lastFrameAt = 0;
  }

  async initializeScene() {
    this.onProgress({ stage: "runtime", message: "بارگذاری PlayCanvas Engine" });
    await this.loadScript("../../engines/playcanvas/vendor/playcanvas.min.js");
    const P = globalThis.pc;
    if (!P) throw new Error("PlayCanvas Engine 2.24.3 runtime is unavailable");
    const gl = this.canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error("WebGL2 is unavailable in this browser");
    this.app = new P.Application(this.canvas, { gl, antialias: false, powerPreference: "high-performance" });
    this.runtimeCapabilities(true);
    this.app.setCanvasFillMode(P.FILLMODE_FILL_WINDOW);
    this.app.setCanvasResolution(P.RESOLUTION_AUTO);
    this.onProgress({ stage: "scene", message: "بارگذاری مشخصات صحنه" });
    this.spec = await this.assets.json(SCENE_URL);
    this.app.scene.ambientLight = new P.Color(...this.spec.ambient.hemisphere.sky);
    const sun = new P.Entity("sun");
    sun.addComponent("light", {
      type: "directional",
      intensity: this.spec.sun.intensity,
      color: new P.Color(...this.spec.sun.color),
      castShadows: this.game.graphics.profile().shadows,
      shadowMapResolution: this.game.graphics.profile().shadowMapSize,
    });
    sun.setPosition(...this.spec.sun.sun_position.map(value => value * 60));
    sun.lookAt(0, 0, 0);
    this.app.root.addChild(sun);
    this.sun = sun;

    const camera = new P.Entity("player-camera");
    camera.addComponent("camera", {
      fov: this.spec.cameras.orbit_initial.fov_deg,
      nearClip: .1,
      farClip: 500,
      clearColorBuffer: true,
      clearColor: new P.Color(.53, .65, .83),
    });
    const orbit = this.spec.cameras.orbit_initial;
    const offset = new P.Vec3(...orbit.position);
    const target = new P.Vec3(this.game.state.worldPosition.x, 0, this.game.state.worldPosition.z);
    offset.sub(new P.Vec3(...orbit.target));
    this.orbitTarget = target;
    this.orbitRadius = offset.length();
    this.orbitAlpha = Math.atan2(offset.x, offset.z);
    this.orbitBeta = Math.acos(offset.y / this.orbitRadius);
    camera.setPosition(target.clone().add(offset));
    camera.lookAt(target);
    this.app.root.addChild(camera);
    this.camera = camera;
    this.cityBuilder = new PlayCanvasCityBuilder(this.app, P, this.game);
    this.cityBuilder.camera = this.camera;
    this.cityBuilder.orbitTarget = this.orbitTarget;
    this.onProgress({ stage: "assets", message: "ساخت محلهٔ مشترک", loaded: 0, total: 1 });
    this.cityBuilder.initialize();
    const activeProperty = this.game.state.properties.find(property => property.id === this.game.state.activePropertyId);
    if (activeProperty) this.cityBuilder.enterProperty(activeProperty);
    this.onProgress({ stage: "assets", message: "محلهٔ ۴۸ قطعه‌ای آماده شد", loaded: 1, total: 1 });

    this.pointers = new Map();
    this.canvas.addEventListener("pointerdown", this.pointerDown = event => {
      this.canvas.setPointerCapture?.(event.pointerId);
      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    });
    this.canvas.addEventListener("pointermove", this.pointerMove = event => {
      const previous = this.pointers.get(event.pointerId);
      if (!previous) return;
      if (this.pointers.size === 1) {
        const sensitivity = .005 * (this.game.state.settings.sensitivity || 1);
        this.orbitAlpha -= (event.clientX - previous.x) * sensitivity;
        this.orbitBeta = Math.max(.15, Math.min(1.5, this.orbitBeta + (event.clientY - previous.y) * sensitivity));
      } else if (this.pointers.size >= 2) {
        const points = [...this.pointers.values()];
        const oldDistance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
        const updated = points.map(point => point === previous ? { x: event.clientX, y: event.clientY } : point);
        const newDistance = Math.hypot(updated[0].x - updated[1].x, updated[0].y - updated[1].y);
        if (newDistance > 0) this.orbitRadius = Math.max(this.spec.cameras.orbit_initial.min_radius,
          Math.min(this.spec.cameras.orbit_initial.max_radius, this.orbitRadius * oldDistance / newDistance));
      }
      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      this.#updateOrbit();
    });
    this.canvas.addEventListener("pointerup", this.pointerUp = event => this.pointers.delete(event.pointerId));
    this.canvas.addEventListener("pointercancel", this.pointerCancel = event => this.pointers.delete(event.pointerId));

    this.app.on("update", () => {
      const now = performance.now();
      if (this.lastFrameAt) {
        this.frames.push(now - this.lastFrameAt);
        if (this.frames.length > 120) this.frames.shift();
      }
      this.lastFrameAt = now;
    });
    this.app.start();
    this.onProgress({ stage: "ready", message: "صحنه آماده است" });
  }

  #updateOrbit() {
    if (!this.camera || !this.orbitTarget) return;
    const sinBeta = Math.sin(this.orbitBeta);
    this.camera.setPosition(
      this.orbitTarget.x + this.orbitRadius * sinBeta * Math.sin(this.orbitAlpha),
      this.orbitTarget.y + this.orbitRadius * Math.cos(this.orbitBeta),
      this.orbitTarget.z + this.orbitRadius * sinBeta * Math.cos(this.orbitAlpha),
    );
    this.camera.lookAt(this.orbitTarget);
  }

  setCamera(camera) {
    if (!camera || !this.app) return false;
    this.app.root.findComponents("camera").forEach(component => { component.enabled = component.entity === camera; });
    this.camera = camera;
    return true;
  }

  move(direction) {
    if (!this.camera) return;
    const candidate = this.orbitTarget.clone();
    const step = (this.spec?.cameras.walk_initial.speed || 5) * .08 * (this.game.state.settings.sensitivity || 1);
    if (direction === "forward") candidate.z -= step;
    if (direction === "back") candidate.z += step;
    if (direction === "left") candidate.x -= step;
    if (direction === "right") candidate.x += step;
    candidate.x = Math.max(-116, Math.min(116, candidate.x));
    candidate.z = Math.max(-86, Math.min(86, candidate.z));
    if (this.game.city.isBlocked(candidate.x, candidate.z)) return;
    const delta = candidate.clone().sub(this.orbitTarget);
    this.orbitTarget.copy(candidate);
    this.camera.setPosition(this.camera.getPosition().add(delta));
    this.camera.lookAt(this.orbitTarget);
    this.cityBuilder.setPlayerPosition(candidate);
    this.game.state.worldPosition = { x: candidate.x, y: 1.7, z: candidate.z };
  }

  interact(target = "founders") {
    this.game.recordInteraction("district", 1, { district: target });
    return { ok: true, target };
  }

  moveTo(target) { return this.cityBuilder?.moveTo(target) || false; }
  enterProperty(property) { return this.cityBuilder?.enterProperty(property) || false; }
  leaveProperty() { return this.cityBuilder?.leaveProperty() || false; }
  previewStructure(kind, plotId, rotation) { return this.cityBuilder?.previewStructure(kind, plotId, rotation) || false; }
  clearPreview() { this.cityBuilder?.clearPreview(); }
  placeStructure(structure) { this.cityBuilder?.placeStructure(structure); }

  setProfile(profile) {
    if (!this.app) return false;
    const settings = { low: [1, 512], balanced: [1.5, 1024], high: [2, 2048] }[profile];
    if (!settings) return false;
    this.app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, settings[0]);
    if (this.sun?.light) {
      this.sun.light.shadowMapResolution = settings[1];
      this.sun.light.castShadows = profile !== "low";
      this.sun.light.update = true;
    }
    this.app.resizeCanvas();
    return true;
  }

  pause() { super.pause(); this.app?.stop(); }
  resume() { super.resume(); this.app?.start(); }

  diagnostics() {
    return { ...super.diagnostics(), activeMeshes: this.app?.scene?.layers?.layerList?.reduce((n, layer) => n + layer.meshInstances.length, 0) ?? null };
  }

  async cleanup() {
    this.cityBuilder?.cleanup();
    this.cityBuilder = null;
    this.canvas.removeEventListener("pointerdown", this.pointerDown);
    this.canvas.removeEventListener("pointermove", this.pointerMove);
    this.canvas.removeEventListener("pointerup", this.pointerUp);
    this.canvas.removeEventListener("pointercancel", this.pointerCancel);
    this.app?.destroy();
    this.app = null;
    this.city = null;
    this.camera = null;
    this.sun = null;
  }
}
