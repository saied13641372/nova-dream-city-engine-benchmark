import { EngineAdapter } from "./EngineAdapter.js";

const SCENE_URL = new URL("../../shared-assets/scene.json", import.meta.url).href;
const GLB_URL = new URL("../../shared-assets/models/dream-city.glb", import.meta.url).href;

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
    await this.loadScript("../../engines/babylon/vendor/babylonjs.loaders.min.js");
    const B = globalThis.BABYLON;
    if (!B) throw new Error("Babylon.js 9.33.0 runtime is unavailable");

    this.onProgress({ stage: "scene", message: "بارگذاری مشخصات صحنه" });
    this.spec = await this.assets.json(SCENE_URL);
    this.engine = new B.Engine(this.canvas, false, { preserveDrawingBuffer: true }, true);
    this.runtimeCapabilities(this.engine.webGLVersion >= 2);
    this.scene = new B.Scene(this.engine);
    this.scene.clearColor = B.Color4.FromHexString("#87a7d4ff");
    this.camera = new B.FreeCamera("player", new B.Vector3(...this.spec.cameras.orbit_initial.position), this.scene);
    this.camera.setTarget(new B.Vector3(...this.spec.cameras.orbit_initial.target));
    this.camera.minZ = .1;
    this.camera.attachControl(this.canvas, true);

    this.sun = new B.DirectionalLight("sun", new B.Vector3(...this.spec.sun.direction), this.scene);
    this.sun.intensity = this.spec.sun.intensity;
    this.sun.diffuse = new B.Color3(...this.spec.sun.color);
    const hemi = new B.HemisphericLight("hemi", new B.Vector3(0, 1, 0), this.scene);
    hemi.intensity = this.spec.ambient.hemisphere.intensity;

    this.onProgress({ stage: "assets", message: "آماده‌سازی مدل مشترک", loaded: 0, total: 0 });
    await this.assets.response(GLB_URL);
    const imported = await B.SceneLoader.ImportMeshAsync(
      "", GLB_URL, "", this.scene,
      event => this.onProgress({ stage: "assets", message: "بارگذاری مدل شهر", loaded: event.loaded, total: event.total || 0 }),
    );
    this.meshes = imported.meshes;
    for (const mesh of this.meshes) mesh.receiveShadows = true;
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
    const step = (this.spec?.cameras.walk_initial.speed || 5) * .03 * (this.game.state.settings.sensitivity || 1);
    if (direction === "forward") this.camera.position.z -= step;
    if (direction === "back") this.camera.position.z += step;
    if (direction === "left") this.camera.position.x -= step;
    if (direction === "right") this.camera.position.x += step;
    this.game.state.worldPosition = {
      x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z,
    };
  }

  interact(target = "founders") {
    this.game.recordInteraction("district", 1, { district: target });
    return { ok: true, target };
  }

  setProfile(profile) {
    if (!this.engine) return false;
    const quality = this.game.graphics.profile();
    const scaling = 1 / Math.min(window.devicePixelRatio || 1, quality.pixelRatio);
    this.engine.setHardwareScalingLevel(scaling);
    if (quality.shadows && !this.shadowGenerator) {
      this.shadowGenerator = new BABYLON.ShadowGenerator(quality.shadowMapSize, this.sun);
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
      this.pipeline = new BABYLON.DefaultRenderingPipeline("nova-quality", true, this.scene, [this.camera]);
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
    this.pipeline?.dispose();
    this.shadowGenerator?.dispose();
    this.scene?.dispose();
    this.engine?.dispose();
    this.scene = null;
    this.engine = null;
    this.sun = null;
  }
}
