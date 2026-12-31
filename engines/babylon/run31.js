/* NOVA DREAM CITY — RUN-31 — Babylon.js benchmark page.
 * Shared scene spec: ../../shared-assets/scene.json (v1.1.0) + unchanged shared GLB.
 * New vs RUN-28: Low/Balanced/High profiles, diagnostics panel, prototype LOD proxies,
 * adaptive auto mode with hysteresis, drive-mode vehicle, input-to-frame latency probe.
 * HONESTY: prototype capabilities only; no physical-device claims are made anywhere here.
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
  orbitCam.wheelDeltaPercentage = 0.02;
  orbitCam.pinchDeltaPercentage = 0.02;
  orbitCam.attachControl(canvas, true);
  orbitCam.inertia = 0.85;

  /* ------------------------------------------------------------------- sky */
  const sky = BABYLON.MeshBuilder.CreateSphere("skydome", { diameter: 300, sideOrientation: BABYLON.Mesh.BACKSIDE }, scene);
  const skyTex = new BABYLON.DynamicTexture("skyTex", { width: 8, height: 256 }, scene, false);
  const ctx = skyTex.getContext();
  const top = spec.sky.top, hor = spec.sky.horizon, gnd = spec.sky.ground;
  for (let y = 0; y < 256; y++) {
    const v = y / 255;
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
  sky.isPickable = false; sky.renderingGroupId = 0;

  /* ---------------------------------------------------------------- lights */
  const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(...spec.sun.direction), scene);
  sun.intensity = spec.sun.intensity;
  sun.diffuse = new BABYLON.Color3(...spec.sun.color);
  sun.position = new BABYLON.Vector3(...spec.sun.sun_position).scale(60);
  const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = spec.ambient.hemisphere.intensity * 2.2;
  hemi.diffuse = new BABYLON.Color3(...spec.ambient.hemisphere.sky);
  hemi.groundColor = new BABYLON.Color3(...spec.ambient.hemisphere.ground);

  /* ---------------------------------------------------------------- shadows */
  const shadowGen = new BABYLON.ShadowGenerator(2048, sun);
  shadowGen.usePercentageCloserFiltering = true;
  shadowGen.bias = 0.0008; shadowGen.normalBias = 0.02;

  /* ------------------------------------------------------------- scene load */
  const t0 = performance.now();
  const imported = await BABYLON.SceneLoader.ImportMeshAsync("", GLB_URL, "", scene);
  const loadMs = performance.now() - t0;
  const vehicleNames = new Set(spec.interactables.vehicle);
  const nodes = { buildings: [], vehicle: [], vegetation: [] };
  imported.meshes.forEach(m => {
    if (m.name === "skydome") return;
    m.receiveShadows = true;
    m.isPickable = /building_|vehicle_/.test(m.name);
    if (/building_/.test(m.name)) nodes.buildings.push(m);
    if (vehicleNames.has(m.name)) nodes.vehicle.push(m);
    if (/tree_|bush_/.test(m.name)) nodes.vegetation.push(m);
  });
  imported.meshes.forEach(m => {
    if (/building_|vehicle_|tree_|bush_/.test(m.name)) shadowGen.addShadowCaster(m, false);
  });

  /* ------------------------------------------------- prototype LOD (v1.7 §53.3)
   * Runtime-generated low-poly proxies for vegetation, registered as native LOD levels.
   * Same spec in every engine (scene.json §lod_prototype). PROTOTYPE ONLY — not HLOD. */
  const proxyMat = new BABYLON.StandardMaterial("proxyMat", scene);
  proxyMat.diffuseColor = BABYLON.Color3.FromHexString("#3f7d38");
  let lodProxyCount = 0;
  nodes.vegetation.forEach(m => {
    let proxy = null;
    if (/tree_foliage/.test(m.name)) {
      proxy = BABYLON.MeshBuilder.CreateCylinder(m.name + "_lod", { height: 2.6, diameterTop: 0, diameterBottom: 2.2, tessellation: 6 }, scene);
      proxy.position.copyFrom(m.position); proxy.position.y += 0.6;
    } else if (/tree_trunk/.test(m.name)) {
      proxy = BABYLON.MeshBuilder.CreateCylinder(m.name + "_lod", { height: 1.2, diameter: 0.3, tessellation: 6 }, scene);
      proxy.position.copyFrom(m.position);
    } else if (/bush_/.test(m.name)) {
      proxy = BABYLON.MeshBuilder.CreateSphere(m.name + "_lod", { diameter: 1.0, segments: 4 }, scene);
      proxy.position.copyFrom(m.position);
    }
    if (proxy) {
      proxy.material = proxyMat; proxy.receiveShadows = true;
      m.__lodProxy = proxy; m.__lodEnabled = false;
      proxy.setEnabled(false);
      lodProxyCount++;
    }
  });
  function setLod(dist) {
    nodes.vegetation.forEach(m => {
      if (!m.__lodProxy) return;
      if (dist === Infinity) {
        if (m.__lodEnabled) { m.removeLODLevel(m.__lodProxy); m.__lodProxy.setEnabled(false); m.__lodEnabled = false; }
      } else if (!m.__lodEnabled) {
        m.addLODLevel(dist, m.__lodProxy);
        m.__lodProxy.setEnabled(true);
        m.__lodEnabled = true;
      }
    });
  }
  setLod(55); // balanced default

  /* -------------------------------------------------------- tone mapping */
  const ipc = scene.imageProcessingConfiguration;
  ipc.toneMappingEnabled = true;
  ipc.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
  ipc.exposure = 1.0; ipc.contrast = 1.15;

  /* ------------------------------------------------------- cameras / modes */
  const walkCam = new BABYLON.FreeCamera("walk", new BABYLON.Vector3(...spec.cameras.walk_initial.position), scene);
  walkCam.minZ = 0.1;
  let walkYaw = spec.cameras.walk_initial.yaw_deg * Math.PI / 180, walkPitch = 0;
  const keys = {};
  window.addEventListener("keydown", e => { keys[e.key.toLowerCase()] = true; });
  window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });

  const pipeline = new BABYLON.DefaultRenderingPipeline("nova", true, scene, [orbitCam, walkCam]);
  pipeline.samples = 4;
  pipeline.fxaaEnabled = true;
  pipeline.bloomEnabled = true; pipeline.bloomThreshold = 0.92; pipeline.bloomWeight = 0.18;

  /* ------------------------------------------------- input-to-frame latency probe
   * Page-internal measure only: time between the last pointer event and the next
   * rendered frame. NOT end-to-end device touch latency. */
  let lastInputT = null, lastInputLatency = null;
  ["pointerdown", "pointermove", "pointerup"].forEach(t => canvas.addEventListener(t, () => { lastInputT = performance.now(); }, { passive: true }));

  /* ------------------------------------------------------------ vehicle */
  const carY = spec.vehicle.start_position[1], carZ = spec.vehicle.start_position[2];
  const bounds = spec.vehicle.bounds_x, aiSpeed = spec.vehicle.speed_ms;
  const drv = spec.vehicle.drive;
  const base = nodes.vehicle.map(m => ({ m, x: m.position.x, q: m.rotationQuaternion ? m.rotationQuaternion.clone() : null }));
  let carDir = 1, carX = spec.vehicle.start_position[0], aiMoving = true;
  let driveMode = false, driveV = 0;
  let drag = null, lastTouch = null;
  canvas.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, __lastX: e.clientX, __lastY: e.clientY }; if (mode === "walk") lastTouch = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener("pointermove", e => {
    if (mode === "walk" && lastTouch && e.buttons) {
      walkYaw += (e.clientX - lastTouch.x) * 0.005;
      walkPitch = Math.max(-1.2, Math.min(1.2, walkPitch - (e.clientY - lastTouch.y) * 0.005));
      lastTouch = { x: e.clientX, y: e.clientY };
    }
  });
  canvas.addEventListener("pointerup", () => { drag = null; lastTouch = null; });
  let walkFwd = 0;
  const btn = id => document.getElementById(id);
  btn("fwd").addEventListener("pointerdown", () => walkFwd = 1);
  btn("bwd").addEventListener("pointerdown", () => walkFwd = -1);
  window.addEventListener("pointerup", () => walkFwd = 0);
  const zAxis = new BABYLON.Vector3(0, 0, 1);
  function placeCar(x, spin) {
    base.forEach(b => {
      if (b.m.name === "vehicle_body") b.m.position.set(x, carY, carZ);
      else {
        b.m.position.set(b.x - spec.vehicle.start_position[0] + x, b.m.position.y, b.m.position.z);
        const q = b.q ? b.q.clone() : BABYLON.Quaternion.Identity();
        b.m.rotationQuaternion = q.multiply(BABYLON.Quaternion.RotationAxis(zAxis, spin));
      }
    });
  }

  /* ---------------------------------------------------------- selection */
  const hl = new BABYLON.HighlightLayer("hl", scene);
  const selBox = document.getElementById("sel");
  scene.onPointerObservable.add(info => {
    if (info.type !== BABYLON.PointerEventTypes.POINTERTAP) return;
    if (mode !== "orbit") return;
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
  let profile = "balanced";
  function applyProfile(p) {
    profile = p;
    if (p === "low") {
      shadowGen.mapSize = 512; shadowGen.usePercentageCloserFiltering = false; shadowGen.useExponentialShadowMap = true;
      pipeline.bloomEnabled = false; pipeline.samples = 1; pipeline.fxaaEnabled = false;
      ipc.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_STANDARD;
      engine.setHardwareScalingLevel(1 / 1.0);
      setLod(35);
    } else if (p === "balanced") {
      shadowGen.mapSize = 1024; shadowGen.usePercentageCloserFiltering = true; shadowGen.useExponentialShadowMap = false;
      pipeline.bloomEnabled = false; pipeline.samples = 1; pipeline.fxaaEnabled = true;
      ipc.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
      const dpr = window.devicePixelRatio || 1;
      engine.setHardwareScalingLevel(Math.max(1, dpr / 1.5));
      setLod(55);
    } else { // high
      shadowGen.mapSize = 2048; shadowGen.usePercentageCloserFiltering = true; shadowGen.useExponentialShadowMap = false;
      pipeline.bloomEnabled = true; pipeline.samples = 4; pipeline.fxaaEnabled = true;
      ipc.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
      engine.setHardwareScalingLevel(1);
      setLod(Infinity);
    }
    engine.resize();
  }

  /* --------------------------------------------- adaptive auto (hysteresis) */
  const ORDER = ["low", "balanced", "high"];
  let autoMode = false;
  const A = spec.adaptive;
  let winStart = performance.now(), winFrames = [];
  let badWins = 0, goodWins = 0, runElapsed = 0;
  const switchLog = [];
  function setBanner(text) {
    const b = document.getElementById("banner");
    if (!text) { b.style.display = "none"; return; }
    b.textContent = text; b.style.display = "block";
    setTimeout(() => { b.style.display = "none"; }, 6000);
  }
  function adaptiveTick(dtMs) {
    if (!autoMode) return;
    runElapsed += dtMs / 1000;
    winFrames.push(dtMs);
    if (runElapsed < A.no_switch_before_s) return;
    if ((performance.now() - winStart) / 1000 < A.sample_window_s) return;
    winStart = performance.now();
    const sorted = [...winFrames].sort((x, y) => x - y);
    const p95 = sorted[Math.floor(sorted.length * 0.95)] || sorted[sorted.length - 1];
    const budget = spec.profiles[profile].p95_frame_budget_ms;
    const idx = ORDER.indexOf(profile);
    if (p95 > budget * 1.15) {                       // 15% tolerance band
      badWins++; goodWins = 0;
      if (badWins >= A.drop_after_consecutive_bad_windows && idx > 0) {
        profile = ORDER[idx - 1]; applyProfile(profile);
        switchLog.push({ t: new Date().toISOString(), from: ORDER[idx], to: profile, p95_ms: +p95.toFixed(1), reason: "budget exceeded ×" + badWins });
        setBanner(`Profile switched to ${profile.toUpperCase()} — p95 ${p95.toFixed(0)}ms > budget ${budget}ms`);
        badWins = 0;
      }
    } else if (p95 < budget * 0.7) {
      goodWins++; badWins = 0;
      if (goodWins >= A.raise_after_consecutive_good_windows && idx < ORDER.length - 1) {
        profile = ORDER[idx + 1]; applyProfile(profile);
        switchLog.push({ t: new Date().toISOString(), from: ORDER[idx], to: profile, p95_ms: +p95.toFixed(1), reason: "stable ×" + goodWins });
        setBanner(`Profile raised to ${profile.toUpperCase()} — stable window`);
        goodWins = 0;
      }
    } else { badWins = 0; goodWins = 0; }
    winFrames = [];
  }

  /* ------------------------------------------------------------- UI wiring */
  function setMode(m) {
    mode = m;
    orbitCam.detachControl();
    if (m === "orbit") { orbitCam.attachControl(canvas, true); scene.activeCamera = orbitCam; }
    else if (m === "walk") { scene.activeCamera = walkCam; walkCam.position.set(...spec.cameras.walk_initial.position); }
    else { scene.activeCamera = orbitCam; } // drive keeps orbit framing
    btn("mOrbit").classList.toggle("active", m === "orbit");
    btn("mWalk").classList.toggle("active", m === "walk");
    btn("mDrive").classList.toggle("active", m === "drive");
    const wp = btn("walkpad");
    if (wp) wp.style.display = m === "walk" ? "inline" : "none";
  }
  let mode = "orbit";
  btn("pLow").onclick = () => { autoMode = false; applyProfile("low"); mark("pLow"); };
  btn("pBal").onclick = () => { autoMode = false; applyProfile("balanced"); mark("pBal"); };
  btn("pHigh").onclick = () => { autoMode = false; applyProfile("high"); mark("pHigh"); };
  btn("pAuto").onclick = () => { autoMode = true; badWins = goodWins = 0; runElapsed = 0; mark("pAuto"); setBanner("Auto adaptive mode enabled (prototype)"); };
  btn("mOrbit").onclick = () => setMode("orbit");
  btn("mWalk").onclick = () => setMode("walk");
  btn("mDrive").onclick = () => setMode("drive");
  btn("vOn").onclick = () => { aiMoving = true; mark("vOn"); };
  btn("vOff").onclick = () => { aiMoving = false; mark("vOff"); };
  function mark(id) { ["pLow", "pBal", "pHigh", "pAuto", "vOn", "vOff"].forEach(i => btn(i).classList.remove("active")); btn(id).classList.add("active"); }
  applyProfile("balanced");

  /* ------------------------------------------------------- instrumentation */
  const frameTimes = [];
  const bench = {
    engine: "Babylon.js 9.33.0 (RUN-31)",
    profile: () => profile,
    renderer: null,
    frames: frameTimes,
    loadMs,
    resetStats: () => { frameTimes.length = 0; },
    frameCount: () => frameTimes.length,
    lodProxies: () => lodProxyCount,
    lodActive: () => nodes.vegetation.filter(m => m.__lodEnabled).length,
    switches: () => switchLog,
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
    heapMB: () => performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    inputLatencyMs: () => lastInputLatency,
    pickPoint: () => {
      const m = nodes.buildings[0];
      if (!m) return null;
      try {
        m.refreshBoundingInfo && m.refreshBoundingInfo(true);
        const c = m.getBoundingInfo().boundingBox.centerWorld;
        const cam = scene.activeCamera;
        const v = BABYLON.Vector3.Project(c, BABYLON.Matrix.Identity(), scene.getTransformMatrix(),
          cam.viewport.toGlobal(engine.getRenderWidth(), engine.getRenderHeight()));
        const hsl = engine.getHardwareScalingLevel();
        return { x: v.x / hsl, y: v.y / hsl };
      } catch (e) { return null; }
    },
  };
  bench.ready = true;
  window.__bench = bench;
  window.__dbg = { scene, sun, hemi, shadowGen, engine };
  try { const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
        const dbg = gl && gl.getExtension("WEBGL_debug_renderer_info");
        bench.renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : (gl ? "unknown" : null); } catch (e) {}

  const statsEl = document.getElementById("stats");
  const diagEl = document.getElementById("diag");
  let fpsTick = 0;

  /* ------------------------------------------------------------- render loop */
  let last = performance.now();
  engine.runRenderLoop(() => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    frameTimes.push(engine.getDeltaTime());
    if (frameTimes.length > 2000) frameTimes.splice(0, frameTimes.length - 2000);

    if (mode === "drive") {
      let throttle = 0, steer = 0;
      if (drag) { throttle = (drag.y - drag.__lastY); steer = (drag.__lastX - drag.x); drag.__lastY = drag.y; drag.__lastX = drag.x; }
      throttle = (keys["w"] ? 1 : 0) - (keys["s"] ? 1 : 0) + throttle * 0.4;
      steer = (keys["a"] ? 1 : 0) - (keys["d"] ? 1 : 0) + steer * 0.2;
      driveV += throttle * drv.accel_ms2 * dt;
      driveV = Math.max(-drv.max_speed_ms / 2, Math.min(drv.max_speed_ms, driveV));
      if (!throttle) driveV = Math.abs(driveV) < 0.05 ? 0 : driveV * (1 - 2 * dt);
      carX += driveV * dt + steer * 6 * dt;
      carX = Math.max(bounds[0], Math.min(bounds[1], carX));
      aiMoving = false;
      placeCar(carX, (carX - spec.vehicle.start_position[0]) / 0.36);
    } else if (aiMoving) {
      carX += carDir * aiSpeed * dt;
      if (carX > bounds[1]) { carX = bounds[1]; carDir = -1; }
      if (carX < bounds[0]) { carX = bounds[0]; carDir = 1; }
      placeCar(carX, (carX - spec.vehicle.start_position[0]) / 0.36);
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
    if (lastInputT != null) { lastInputLatency = now - lastInputT; lastInputT = null; }
    adaptiveTick(engine.getDeltaTime());
    if ((fpsTick += dt) > 0.5) {
      fpsTick = 0;
      const s = bench.stats();
      statsEl.textContent = `FPS ${s.avg_fps.toFixed(1)} | frame ${s.median_ms?.toFixed(1)}ms | tris ${Math.round(bench.triangles()).toLocaleString()} | ${profile}${autoMode ? " (auto)" : ""}`;
      const dc = bench.drawCalls(), hp = bench.heapMB(), il = bench.inputLatencyMs();
      diagEl.textContent =
        `engine   ${bench.engine}\n` +
        `profile  ${profile}${autoMode ? " / adaptive" : ""} (budget p95 ≤ ${spec.profiles[profile].p95_frame_budget_ms}ms)\n` +
        `draws    ${dc ?? "n/a"}   tris ${Math.round(bench.triangles()).toLocaleString()}\n` +
        `p95     ${s.p95_ms != null ? s.p95_ms.toFixed(1) + " ms" : "—"}   long>50ms ${s.long_frames_gt50ms}\n` +
        `load    ${loadMs.toFixed(0)} ms (asset import; not full navigation)\n` +
        `meshes   ${bench.activeMeshes()}  LOD proxies ${bench.lodProxies()} (${bench.lodActive()} armed)\n` +
        `heap     ${hp != null ? hp + " MB" : "unavailable"}\n` +
        `latency  ${il != null ? il.toFixed(1) + " ms (page-internal)" : "—"}\n` +
        `switches ${switchLog.length}`;
    }
  });

  window.addEventListener("resize", () => engine.resize());
})();
