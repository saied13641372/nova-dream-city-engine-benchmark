import { EngineAdapter } from "./EngineAdapter.js";
import { BabylonCityBuilder } from "./BabylonCityBuilder.js";

const SCENE_URL = new URL("../../shared-assets/scene.json", import.meta.url).href;

export class BabylonAdapter extends EngineAdapter {
  constructor(canvas, game, assets, onProgress) {
    super({ id: "babylon", canvas, game, assets, onProgress });
    this.lastFrameAt = 0;
    this.keyDown = null;
    this.keyUp = null;
  }

  async initializeScene() {
    this.onProgress({ stage: "runtime", message: "بارگذاری Babylon.js" });
    await this.loadScript("../../engines/babylon/vendor/babylon.js");
    const B = globalThis.BABYLON;
    if (!B) throw new Error("Babylon.js 9.33.0 runtime is unavailable");
    this.B = B;

    this.onProgress({ stage: "scene", message: "بارگذاری مشخصات صحنه" });
    this.spec = await this.assets.json(SCENE_URL);
    this.engine = new B.Engine(this.canvas, false, { preserveDrawingBuffer: true }, true);
    this.runtimeCapabilities(this.engine.webGLVersion >= 2);
    this.scene = new B.Scene(this.engine);
    this.scene.clearColor = B.Color4.FromHexString("#87a7d4ff");
    const orbit = this.spec.cameras.orbit_initial;
    const initial = new B.Vector3(...orbit.position);
    const initialTarget = new B.Vector3(...orbit.target);
    const offset = initial.subtract(initialTarget);
    const player = this.game.state.worldPosition;
    const target = new B.Vector3(player.x, 0, player.z);
    this.camera = new B.ArcRotateCamera(
      "player", Math.atan2(offset.x, offset.z), Math.acos(offset.y / offset.length()),
      offset.length(), target, this.scene,
    );
    this.camera.minZ = .1;
    this.camera.lowerRadiusLimit = orbit.min_radius;
    this.camera.upperRadiusLimit = orbit.max_radius;
    this.camera.attachControl(this.canvas, true);

    this.sun = new B.DirectionalLight("sun", new B.Vector3(...this.spec.sun.direction), this.scene);
    this.sun.intensity = this.spec.sun.intensity;
    this.sun.diffuse = new B.Color3(...this.spec.sun.color);
    const hemi = new B.HemisphericLight("hemi", new B.Vector3(0, 1, 0), this.scene);
    hemi.intensity = this.spec.ambient.hemisphere.intensity;

    this.onProgress({ stage: "assets", message: "ساخت محلهٔ مشترک", loaded: 0, total: 1 });
    this.cityBuilder = new BabylonCityBuilder(this.engine, this.scene, this.game, this.game.bus);
    this.cityBuilder.initialize();
    const activeProperty = this.game.state.properties.find(property => property.id === this.game.state.activePropertyId);
    if (activeProperty) this.cityBuilder.enterProperty(activeProperty);
    this.meshes = this.scene.meshes;
    this.onProgress({ stage: "assets", message: "محلهٔ ۴۸ قطعه‌ای آماده شد", loaded: 1, total: 1 });
    this.scene.onBeforeRenderObservable.add(() => {
      const now = performance.now();
      if (this.lastFrameAt) {
        this.frames.push(now - this.lastFrameAt);
        if (this.frames.length > 120) this.frames.shift();
      }
      this.lastFrameAt = now;
    });
    this.engine.runRenderLoop(() => {
      if (this.state === "running") this.scene.render();
    });
    this.onProgress({ stage: "ready", message: "صحنه آماده است" });
  }

  setCamera(camera) {
    if (!camera || !this.scene) return false;
    this.scene.activeCamera = camera;
    this.camera = camera;
    return true;
  }

  move(direction) {
    if (!this.camera) return;
    const target = this.camera.getTarget().clone();
    const step = (this.spec?.cameras.walk_initial.speed || 5) * .08 * (this.game.state.settings.sensitivity || 1);
    if (direction === "forward") target.z -= step;
    if (direction === "back") target.z += step;
    if (direction === "left") target.x -= step;
    if (direction === "right") target.x += step;
    target.x = Math.max(-116, Math.min(116, target.x));
    target.z = Math.max(-86, Math.min(86, target.z));
    if (this.game.city.isBlocked(target.x, target.z)) return;
    this.camera.setTarget(target);
    this.cityBuilder.setPlayerPosition(target);
    this.game.state.worldPosition = {
      x: target.x, y: 1.7, z: target.z,
    };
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
    if (!this.engine) return false;
    const quality = this.game.graphics.profile();
    const scaling = 1 / Math.min(window.devicePixelRatio || 1, quality.pixelRatio);
    this.engine.setHardwareScalingLevel(scaling);
    if (quality.shadows && !this.shadowGenerator) {
      this.shadowGenerator = new this.B.ShadowGenerator(quality.shadowMapSize, this.sun);
      this.shadowGenerator.usePercentageCloserFiltering = profile === "high";
      this.shadowGenerator.useExponentialShadowMap = profile === "balanced";
      for (const mesh of this.meshes || []) {
        if (/building_|vehicle_|tree_|bush_/.test(mesh.name)) this.shadowGenerator.addShadowCaster(mesh, false);
      }
    } else if (quality.shadows && this.shadowGenerator) {
      this.shadowGenerator.mapSize = quality.shadowMapSize;
      this.shadowGenerator.usePercentageCloserFiltering = profile === "high";
      this.shadowGenerator.useExponentialShadowMap = profile === "balanced";
    } else if (!quality.shadows && this.shadowGenerator) {
      this.shadowGenerator.dispose();
      this.shadowGenerator = null;
    }
    if (quality.postProcessing && !this.pipeline) {
      this.pipeline = new this.B.DefaultRenderingPipeline("nova-quality", true, this.scene, [this.camera]);
      this.pipeline.samples = quality.antialias ? 4 : 1;
      this.pipeline.bloomEnabled = quality.bloom;
      this.pipeline.bloomWeight = .18;
    } else if (!quality.postProcessing && this.pipeline) {
      this.pipeline.dispose();
      this.pipeline = null;
    }
    return true;
  }

  pause() {
    super.pause();
    this.engine?.stopRenderLoop();
  }

  resume() {
    super.resume();
    this.engine?.runRenderLoop(() => {
      if (this.state === "running") this.scene?.render();
    });
  }

  diagnostics() {
    return { ...super.diagnostics(), triangles: this.scene?.getActiveIndices?.() ? this.scene.getActiveIndices() / 3 : null };
  }

  async cleanup() {
    this.cityBuilder?.cleanup();
    this.cityBuilder = null;
    this.pipeline?.dispose();
    this.shadowGenerator?.dispose();
    this.scene?.dispose();
    this.engine?.dispose();
    this.scene = null;
    this.engine = null;
    this.sun = null;
  }
}
