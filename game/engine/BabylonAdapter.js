export class BabylonAdapter {
  constructor(canvas, game) { this.canvas = canvas; this.game = game; this.engine = null; this.scene = null; this.mode = "orbit"; }
  async start() {
    await this.loadScript("../../engines/babylon/vendor/babylon.js");
    await this.loadScript("../../engines/babylon/vendor/babylonjs.loaders.min.js");
    if (!globalThis.BABYLON) throw new Error("Babylon.js بارگذاری نشد");
    this.engine = new BABYLON.Engine(this.canvas, true, { preserveDrawingBuffer: true }, true);
    this.scene = new BABYLON.Scene(this.engine);
    this.scene.clearColor = BABYLON.Color4.FromHexString("#87a7d4ff");
    const spec = await fetch("../../shared-assets/scene.json").then(r => r.ok ? r.json() : Promise.reject(new Error("scene.json در دسترس نیست")));
    this.spec = spec;
    this.camera = new BABYLON.FreeCamera("player", new BABYLON.Vector3(...spec.cameras.walk_initial.position), this.scene);
    this.camera.minZ = .1;
    this.camera.attachControl(this.canvas, true);
    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(...spec.sun.direction), this.scene);
    sun.intensity = spec.sun.intensity;
    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0,1,0), this.scene);
    hemi.intensity = spec.ambient.hemisphere.intensity;
    await BABYLON.SceneLoader.ImportMeshAsync("", "../../shared-assets/models/dream-city.glb", "", this.scene);
    this.keys = new Set();
    window.addEventListener("keydown", this.keyDown = e => this.keys.add(e.key.toLowerCase()));
    window.addEventListener("keyup", this.keyUp = e => this.keys.delete(e.key.toLowerCase()));
    this.engine.runRenderLoop(() => this.scene.render());
  }
  loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = [...document.scripts].find(s => s.src.endsWith(src));
      if (existing) return resolve();
      const script = document.createElement("script");
      script.src = src; script.onload = resolve; script.onerror = () => reject(new Error(`بارگذاری نشد: ${src}`)); document.head.appendChild(script);
    });
  }
  move(direction) {
    if (!this.camera) return;
    const speed = this.spec?.cameras.walk_initial.speed || 5;
    const delta = direction === "forward" ? 1 : direction === "back" ? -1 : 0;
    if (direction === "left") this.camera.position.x -= speed * .03;
    if (direction === "right") this.camera.position.x += speed * .03;
    if (delta) {
      this.camera.position.z += delta * speed * .03;
    }
    this.game.state.worldPosition = { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z };
  }
  interact() { this.game.recordInteraction("district", 1, { district: "founders" }); }
  setProfile(profile) {
    if (!this.engine) return;
    const scaling = profile === "low" ? 1.5 : profile === "balanced" ? 1.15 : 1;
    this.engine.setHardwareScalingLevel(scaling);
  }
  async destroy() {
    window.removeEventListener("keydown", this.keyDown);
    window.removeEventListener("keyup", this.keyUp);
    this.engine?.dispose();
  }
}
