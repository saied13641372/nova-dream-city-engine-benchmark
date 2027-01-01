export class PlayCanvasAdapter {
  constructor(canvas, game) { this.canvas = canvas; this.game = game; this.app = null; }
  async start() {
    await this.loadScript("../../engines/playcanvas/vendor/playcanvas.min.js");
    if (!globalThis.pc) throw new Error("PlayCanvas بارگذاری نشد");
    const gl = this.canvas.getContext("webgl2", { alpha:false, antialias:false, preserveDrawingBuffer:true });
    this.app = new pc.Application(this.canvas, { gl, antialias:false, powerPreference:"high-performance" });
    this.app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
    this.app.setCanvasResolution(pc.RESOLUTION_AUTO);
    const [spec, asset] = await Promise.all([
      fetch("../../shared-assets/scene.json").then(r => r.ok ? r.json() : Promise.reject(new Error("scene.json در دسترس نیست"))),
      new Promise((resolve,reject) => {
        const a = new pc.Asset("dream-city","container",{url:"../../shared-assets/models/dream-city.glb"});
        this.app.assets.add(a); this.app.assets.load(a); a.on("load",()=>resolve(a)); a.on("error",reject);
      }),
    ]);
    this.spec = spec;
    const city = asset.resource.instantiateRenderEntity();
    this.app.root.addChild(city);
    const sun = new pc.Entity("sun");
    sun.addComponent("light",{type:"directional",intensity:spec.sun.intensity,color:new pc.Color(...spec.sun.color),castShadows:true,shadowMapResolution:1024});
    sun.setPosition(...spec.sun.sun_position.map(v=>v*60)); sun.lookAt(0,0,0); this.app.root.addChild(sun);
    this.camera = new pc.Entity("camera");
    const oc = spec.cameras.orbit_initial;
    this.camera.addComponent("camera",{fov:oc.fov_deg,nearClip:.1,farClip:500,clearColorBuffer:true,clearColor:new pc.Color(.53,.65,.83)});
    this.app.root.addChild(this.camera);
    this.camera.setPosition(...spec.cameras.walk_initial.position);
    this.app.start();
  }
  loadScript(src) {
    return new Promise((resolve,reject) => {
      const existing = [...document.scripts].find(s => s.src.endsWith(src));
      if (existing) return resolve();
      const script=document.createElement("script"); script.src=src; script.onload=resolve; script.onerror=()=>reject(new Error(`بارگذاری نشد: ${src}`)); document.head.appendChild(script);
    });
  }
  move(direction) {
    if (!this.camera) return;
    const pos=this.camera.getPosition();
    const speed=(this.spec?.cameras.walk_initial.speed||5)*.03;
    if(direction==="forward") pos.z-=speed;
    if(direction==="back") pos.z+=speed;
    if(direction==="left") pos.x-=speed;
    if(direction==="right") pos.x+=speed;
    this.camera.setPosition(pos);
    this.game.state.worldPosition={x:pos.x,y:pos.y,z:pos.z};
  }
  interact() { this.game.recordInteraction("district",1,{district:"founders"}); }
  setProfile(profile) {
    if (!this.app) return;
    this.app.graphicsDevice.maxPixelRatio=profile==="low"?1:profile==="balanced"?1.5:2;
  }
  async destroy() { this.app?.destroy(); }
}
