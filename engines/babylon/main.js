/* NOVA DREAM CITY — RUN-28 — Babylon.js implementation.
 * Loads the ONE shared asset package (shared-assets/) so geometry, textures,
 * materials, lighting, cameras and vehicle behaviour are identical across engines.
 */
(async function () {
  "use strict";
  const GLB_URL = "../../shared-assets/models/dream-city.glb";
  const SPEC_URL = "../../shared-assets/scene.json";

  const canvas = document.getElementById("c");
  const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true }, true);
  const spec = await fetch(SPEC_URL).then(r => r.json());

  const scene = new BABYLON.Scene(engine);
  scene.clearColor = BABYLON.Color4.FromHexString("#86a7d4ff");

  /* ---------------------------------------------------------------- camera */
  const oc = spec.cameras.orbit_initial;
  const orbitCam = new BABYLON.ArcRotateCamera(
    "orbit", Math.atan2(oc.position[0] - oc.target[0], oc.position[2] - oc.target[2]),
    Math.acos((oc.position[1] - oc.target[1]) / Math.hypot(
      oc.position[0] - oc.target[0], oc.position[1] - oc.target[1], oc.position[2] - oc.target[2])),
    Math.hypot(oc.position[0] - oc.target[0], oc.position[2] - oc.target[2]),
    new BABYLON.Vector3(...oc.target), scene);
  orbitCam.fov = oc.fov_deg * Math.PI / 180;
  orbitCam.lowerRadiusLimit = oc.min_radius;
  orbitCam.upperRadiusLimit = oc.max_radius;
  orbitCam.lowerBetaLimit = 0.15; orbitCam.upperBetaLimit = 1.52;
  orbitCam.wheelDeltaPercentage = 0.02;   // zoom
  orbitCam.pinchDeltaPercentage = 0.02;   // touch pinch zoom
  orbitCam.attachControl(canvas, true);
  orbitCam.inertia = 0.85;

  /* ------------------------------------------------------------------- sky */
  const sky = BABYLON.MeshBuilder.CreateSphere("skydome", { diameter: 300, sideOrientation: BABYLON.Mesh.BACKSIDE }, scene);
  const skyTex = new BABYLON.DynamicTexture("skyTex", { width: 8, height: 256 }, scene, false);
  const ctx = skyTex.getContext();
  const top = spec.sky.top, hor = spec.sky.horizon, gnd = spec.sky.ground;
  for (let y = 0; y < 256; y++) {
    const v = y / 255;                       // 0 = top of texture, sphere v=1 top
    const t = Math.min(1, Math.max(0, (v - 0.5) / 0.5));
    const mix = (a, b, t) => a.map((c, i) => Math.round(255 * (c + (b[i] - c) * t)));
    const col = v >= 0.5 ? mix(hor, top, t) : mix(hor, gnd, 1 - t);
    ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
    ctx.fillRect(0, y, 8, 1);
  }
  skyTex.update();
  const skyMat = new BABYLON.StandardMaterial("skyMat", scene);
  skyMat.emissiveTexture = skyTex; skyMat.diffuseColor = BABYLON.Color3.Black();
  skyMat.disableLighting = true; skyMat.backFaceCulling = false;
  sky.material = skyMat;
  sky.isPickable = false; sky.infiniteDistance = false; sky.renderingGroupId = 0;

  /* ---------------------------------------------------------------- lights */
  const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(...spec.sun.direction), scene);
  sun.intensity = spec.sun.intensity;
  sun.diffuse = new BABYLON.Color3(...spec.sun.color);
  sun.position = new BABYLON.Vector3(...spec.sun.sun_position).scale(60);
  const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = spec.ambient.hemisphere.intensity * 2.2;  // PBR materials need more ambient without an IBL probe
  hemi.diffuse = new BABYLON.Color3(...spec.ambient.hemisphere.sky);
  hemi.groundColor = new BABYLON.Color3(...spec.ambient.hemisphere.ground);

  /* ---------------------------------------------------------------- shadows */
  const shadowGen = new BABYLON.ShadowGenerator(spec.profiles.realistic.shadow_map_size, sun);
  shadowGen.usePercentageCloserFiltering = true;
  shadowGen.bias = 0.0008;

  /* ------------------------------------------------------------- scene load */
  const t0 = performance.now();
  const imported = await BABYLON.SceneLoader.ImportMeshAsync("", GLB_URL, "", scene);
  const loadMs = performance.now() - t0;
  const vehicleNames = new Set(spec.interactables.vehicle);
  const nodes = { buildings: [], vehicle: [] };
  imported.meshes.forEach(m => {
    if (m.name === "skydome") return;
    m.receiveShadows = true;
    m.isPickable = /building_|vehicle_/.test(m.name);
    if (/building_/.test(m.name)) nodes.buildings.push(m);
    if (vehicleNames.has(m.name)) nodes.vehicle.push(m);
  });
  // Only discrete objects cast shadows — the terrain must NOT cast (prevents full-scene self-shadowing)
  imported.meshes.forEach(m => {
    if (/building_|vehicle_|tree_|bush_/.test(m.name)) shadowGen.addShadowCaster(m, false);
  });
  shadowGen.normalBias = 0.02;
  // subtle contact darkening baked by shadow: keep AO suggestion via slight ground tint handled in GLB

  /* -------------------------------------------------------- tone mapping */
  const ipc = scene.imageProcessingConfiguration;
  ipc.toneMappingEnabled = true;
  ipc.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
  ipc.exposure = 1.0; ipc.contrast = 1.15; ipc.vignetteEnabled = false;

  /* ------------------------------------------------------- walk camera */
  const walkCam = new BABYLON.FreeCamera("walk", new BABYLON.Vector3(...spec.cameras.walk_initial.position), scene);
  walkCam.minZ = 0.1;
  let walkYaw = spec.cameras.walk_initial.yaw_deg * Math.PI / 180, walkPitch = 0;
  const keys = {};
  window.addEventListener("keydown", e => { keys[e.key.toLowerCase()] = true; });
  window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
  // touch-drag look
  let lastTouch = null;
  canvas.addEventListener("pointerdown", e => { if (mode === "walk") lastTouch = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener("pointermove", e => {
    if (mode === "walk" && lastTouch && e.buttons) {
      walkYaw += (e.clientX - lastTouch.x) * 0.005;
      walkPitch = Math.max(-1.2, Math.min(1.2, walkPitch - (e.clientY - lastTouch.y) * 0.005));
      lastTouch = { x: e.clientX, y: e.clientY };
    }
  });
  canvas.addEventListener("pointerup", () => lastTouch = null);
  let walkFwd = 0;                               // on-screen buttons
  /* ----------------------------------------------------- post (realistic) */
  const pipeline = new BABYLON.DefaultRenderingPipeline("nova", true, scene, [orbitCam, walkCam]);
  pipeline.samples = 4;                          // MSAA
  pipeline.fxaaEnabled = true;
  pipeline.bloomEnabled = true; pipeline.bloomThreshold = 0.92; pipeline.bloomWeight = 0.18;

  document.getElementById("fwd").addEventListener("pointerdown", () => walkFwd = 1);
  document.getElementById("bwd").addEventListener("pointerdown", () => walkFwd = -1);
  window.addEventListener("pointerup", () => walkFwd = 0);

  /* ----------------------------------------------------------- vehicle AI */
  const carX0 = spec.vehicle.start_position[0];
  const carY = spec.vehicle.start_position[1], carZ = spec.vehicle.start_position[2];
  const bounds = spec.vehicle.bounds_x, speed = spec.vehicle.speed_ms;
  const base = nodes.vehicle.map(m => ({ m, x: m.position.x, q: m.rotationQuaternion ? m.rotationQuaternion.clone() : null }));
  let carDir = 1, carX = carX0, carMoving = true;
  const zAxis = new BABYLON.Vector3(0, 0, 1);

  /* ---------------------------------------------------------- selection */
  const hl = new BABYLON.HighlightLayer("hl", scene);
  const selBox = document.getElementById("sel");
  scene.onPointerObservable.add(info => {
    if (info.type !== BABYLON.PointerEventTypes.POINTERTAP) return;
    if (mode === "walk") return;
    const pick = scene.pick(scene.pointerX, scene.pointerY, m => m.isPickable);
    hl.removeAllMeshes(); selBox.style.display = "none";
    if (pick && pick.pickedMesh) {
      const n = pick.pickedMesh.name;
      hl.addMesh(pick.pickedMesh, BABYLON.Color3.FromHexString("#e07b2a"));
      const label = /building_(\d)/.exec(n) ? "Building " + n.match(/building_(\d)/)[1]
                  : /vehicle/.test(n) ? "Vehicle" : n;
      selBox.textContent = "Selected: " + label;
      selBox.style.display = "block";
    }
  });

  /* ------------------------------------------------- profiles / quality */
  let profile = "realistic";
  function applyProfile(p) {
    profile = p;
    const pr = spec.profiles[p];
    shadowGen.mapSize = pr.shadow_map_size;
    shadowGen.usePercentageCloserFiltering = p === "realistic";
    shadowGen.useExponentialShadowMap = p !== "realistic";
    shadowGen.mapSize = pr.shadow_map_size;
    pipeline.bloomEnabled = pr.bloom;
    pipeline.samples = p === "realistic" ? 4 : 1;
    ipc.toneMappingType = p === "realistic"
      ? BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES
      : BABYLON.ImageProcessingConfiguration.TONEMAPPING_STANDARD;
    const dpr = window.devicePixelRatio || 1;
    engine.setHardwareScalingLevel(p === "mobile" ? Math.max(1, dpr / 1.5) : 1);
  }

  /* ------------------------------------------------------------- UI wiring */
  const btn = id => document.getElementById(id);
  function setMode(m) {
    mode = m;
    orbitCam.detachControl();
    if (m === "orbit") { orbitCam.attachControl(canvas, true); scene.activeCamera = orbitCam; }
    else { scene.activeCamera = walkCam; walkCam.position.set(...spec.cameras.walk_initial.position); }
    btn("mOrbit").classList.toggle("active", m === "orbit");
    btn("mWalk").classList.toggle("active", m === "walk");
    btn("walkpad").style.display = m === "walk" ? "inline" : "none";
  }
  let mode = "orbit";
  btn("pReal").onclick = () => { applyProfile("realistic"); mark("pReal"); };
  btn("pMob").onclick = () => { applyProfile("mobile"); mark("pMob"); };
  btn("mOrbit").onclick = () => setMode("orbit");
  btn("mWalk").onclick = () => setMode("walk");
  btn("vOn").onclick = () => { carMoving = true; mark("vOn"); };
  btn("vOff").onclick = () => { carMoving = false; mark("vOff"); };
  function mark(id) { ["pReal", "pMob", "vOn", "vOff"].forEach(i => btn(i).classList.remove("active")); btn(id).classList.add("active"); }
  applyProfile("realistic");

  /* ------------------------------------------------------- instrumentation */
  const frameTimes = [];
  const bench = {
    engine: "Babylon.js 9.33.0",
    profile: () => profile,
    renderer: null,
    frames: frameTimes,
    loadMs,
    stats() {
      const a = frameTimes.slice(-600);
      const sorted = [...a].sort((x, y) => x - y);
      const avg = a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
      return {
        avg_fps: 1000 / avg,
        median_ms: sorted[Math.floor(sorted.length / 2)] || null,
        p95_ms: sorted[Math.floor(sorted.length * 0.95)] || null,
        long_frames_gt50ms: a.filter(v => v > 50).length,
      };
    },
    triangles: () => scene.getActiveIndices() / 3,
    activeMeshes: () => scene.getActiveMeshes().length,
    drawCalls: () => {
      const dc = engine._drawCalls;
      if (!dc) return null;
      const v = dc.current ?? dc.lastFrameAverage;
      return typeof v === "number" ? v : null;
    },
  };
  bench.ready = true;
  window.__bench = bench;
  window.__dbg = { scene, sun, hemi, shadowGen, engine };
  try { const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
        const dbg = gl && gl.getExtension("WEBGL_debug_renderer_info");
        bench.renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : (gl ? "unknown" : null); } catch (e) {}

  const statsEl = document.getElementById("stats");
  let fpsTick = 0;

  /* ------------------------------------------------------------- render loop */
  let last = performance.now();
  engine.runRenderLoop(() => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    frameTimes.push(engine.getDeltaTime());
    if (frameTimes.length > 2000) frameTimes.splice(0, frameTimes.length - 2000);

    if (carMoving) {
      carX += carDir * speed * dt;
      if (carX > bounds[1]) { carX = bounds[1]; carDir = -1; }
      if (carX < bounds[0]) { carX = bounds[0]; carDir = 1; }
      const spin = (carX - carX0) / 0.36;
      base.forEach(b => {
        if (b.m.name === "vehicle_body") b.m.position.set(carX, carY, carZ);
        else {
          b.m.position.set(b.x - carX0 + carX, b.m.position.y, b.m.position.z);
          const q = b.q ? b.q.clone() : BABYLON.Quaternion.Identity();
          b.m.rotationQuaternion = q.multiply(BABYLON.Quaternion.RotationAxis(zAxis, spin));
        }
      });
    }
    if (mode === "walk") {
      const sp = spec.cameras.walk_initial.speed * dt;
      let mv = (keys["w"] ? 1 : 0) - (keys["s"] ? 1 : 0) + walkFwd;
      let st = (keys["a"] ? 1 : 0) - (keys["d"] ? 1 : 0);
      walkCam.position.x += (Math.sin(walkYaw) * mv + Math.sin(walkYaw + Math.PI / 2) * -st) * sp;
      walkCam.position.z += (Math.cos(walkYaw) * mv + Math.cos(walkYaw + Math.PI / 2) * -st) * sp;
      walkCam.position.y = spec.cameras.walk_initial.eye_height;
      walkCam.rotation.set(walkPitch, walkYaw, 0);
    }
    scene.render();
    if ((fpsTick += dt) > 0.5) {
      fpsTick = 0;
      const s = bench.stats();
      statsEl.textContent = `FPS ${s.avg_fps.toFixed(1)} | frame ${s.median_ms?.toFixed(1)}ms | tris ${Math.round(bench.triangles()).toLocaleString()} | ${profile}`;
    }
  });

  window.addEventListener("resize", () => engine.resize());
})();
