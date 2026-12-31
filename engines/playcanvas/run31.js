/* NOVA DREAM CITY — RUN-31 — PlayCanvas benchmark page (engine-only, no Editor).
 * Shared scene spec: ../../shared-assets/scene.json (v1.1.0) + unchanged shared GLB.
 * New vs RUN-28: Low/Balanced/High profiles, diagnostics panel, prototype LOD proxies
 * (manual distance switch — PlayCanvas engine-only build has no native LOD API; documented
 * as engine-equivalent), adaptive auto mode with hysteresis, drive-mode vehicle,
 * input-to-frame latency probe. HONESTY: prototype capabilities only; no device claims. */
(function () {
  "use strict";
  const GLB_URL = "../../shared-assets/models/dream-city.glb";
  const SPEC_URL = "../../shared-assets/scene.json";

  const canvas = document.getElementById("c");
  /* Custom non-multisampled context: PC 2.24.3 MSAA default framebuffer fails to present
   * on software rasterizers (documented RUN-28 finding, unchanged). */
  const glCtx = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: true, stencil: false, preserveDrawingBuffer: true });
  const app = new pc.Application(canvas, { gl: glCtx, antialias: false, powerPreference: "high-performance" });
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  app.graphicsDevice.maxPixelRatio = window.devicePixelRatio || 1;

  Promise.all([
    fetch(SPEC_URL).then(r => r.json()),
    new Promise((res, rej) => {
      const asset = new pc.Asset("dream-city", "container", { url: GLB_URL });
      app.assets.add(asset);
      app.assets.load(asset);
      asset.on("load", () => res(asset));
      asset.on("error", rej);
    }),
  ]).then(([spec, asset]) => {
    const t0 = performance.now();

    const scene = app.scene;
    scene.toneMapping = pc.TONEMAP_ACES;
    scene.exposure = 1.0;

    const hemi = spec.ambient.hemisphere;
    const ambColor = new pc.Color(hemi.sky[0] * 0.6 + hemi.ground[0] * 0.4,
                                  hemi.sky[1] * 0.6 + hemi.ground[1] * 0.4,
                                  hemi.sky[2] * 0.6 + hemi.ground[2] * 0.4);
    try {
      if (pc.AmbientLight) scene.ambientLight = new pc.AmbientLight({ color: ambColor, intensity: hemi.intensity });
      else scene.ambientLight = ambColor.clone().multiplyScalar(hemi.intensity);
    } catch (e) { scene.ambientLight = ambColor; }

    const sunEnt = new pc.Entity("sun");
    sunEnt.addComponent("light", {
      type: "directional",
      intensity: spec.sun.intensity,
      color: new pc.Color(...spec.sun.color),
      castShadows: true,
      shadowMapResolution: 2048,
      shadowBias: -0.0004,
      normalOffsetBias: 0.02,
      shadowType: pc.SHADOW_PCF3,
    });
    sunEnt.setPosition(...spec.sun.sun_position.map(v => v * 60));
    sunEnt.lookAt(0, 0, 0);
    app.root.addChild(sunEnt);
    const bounceEnt = new pc.Entity("bounce");
    bounceEnt.addComponent("light", {
      type: "directional", intensity: 0.25,
      color: new pc.Color(hemi.sky[0], hemi.sky[1], hemi.sky[2]), castShadows: false,
    });
    bounceEnt.setPosition(-spec.sun.sun_position[0] * 40, 60, -spec.sun.sun_position[2] * 40);
    bounceEnt.lookAt(0, 0, 0);
    app.root.addChild(bounceEnt);

    /* Flat horizon clear color: PC 2.24.3 manual mesh/cubemap presentation fails under
     * SwiftShader (RUN-28 documented limitation). Unchanged — reported, not hidden. */
    const horizonColor = new pc.Color(...spec.sky.horizon);

    const cityRoot = asset.resource.instantiateRenderEntity();
    app.root.addChild(cityRoot);
    const loadMs = performance.now() - t0;

    const vehicleNames = new Set(spec.interactables.vehicle);
    let carEnts = [], baseCar = [], vegEnts = [];
    cityRoot.forEach(e => {
      if (/building_/.test(e.name)) e.__pickable = true;
      if (vehicleNames.has(e.name)) { e.__pickable = true; carEnts.push(e); baseCar.push({ e, p: e.getPosition().clone(), q: e.getRotation().clone() }); }
      if (/tree_|bush_/.test(e.name)) vegEnts.push(e);
    });

    /* ---------------------------------------------- prototype LOD (manual switch)
     * Runtime proxies per scene.json §lod_prototype. Engine-equivalent of Babylon's
     * native addLODLevel: distance check each frame toggles entity enabled state. */
    const proxyMat = new pc.StandardMaterial();
    proxyMat.diffuse = new pc.Color(0.25, 0.49, 0.22);
    proxyMat.update();
    const lodDist = { low: 35, balanced: 55, high: Infinity };
    const proxies = [];
    function createMesh(fn, opts) {
      try { return fn(app.graphicsDevice, opts); } catch (e) { console.warn("proxy mesh failed", e); return null; }
    }
    vegEnts.forEach(e => {
      let shape = null;
      if (/tree_foliage/.test(e.name)) shape = createMesh(pc.createCone, { height: 2.6, baseRadius: 1.1, capSegments: 6, sides: 6 });
      else if (/tree_trunk/.test(e.name)) shape = createMesh(pc.createCylinder, { height: 1.2, radius: 0.15, capSegments: 6, sides: 6 });
      else if (/bush_/.test(e.name)) shape = createMesh(pc.createSphere, { radius: 0.5, segmentsPerAxis: 4 });
      if (!shape) return;
      const pe = new pc.Entity(e.name + "_lod");
      const p = e.getPosition();
      pe.setPosition(p.x, p.y + (/tree_foliage/.test(e.name) ? 0.6 : 0), p.z);
      const r = pe.addComponent("render", { type: "asset" });
      r.meshInstances.forEach(mi => { mi.material = proxyMat; mi.castShadow = true; });
      r.mesh = shape;
      app.root.addChild(pe);
      pe.enabled = false;
      proxies.push({ full: e, proxy: pe });
    });
    function updateLod(dist) {
      const camPos = camEnt ? camEnt.getPosition() : null;
      if (!camPos) return;
      proxies.forEach(px => {
        if (dist === Infinity) { px.full.enabled = true; px.proxy.enabled = false; return; }
        const d = px.full.getPosition().distance(camPos);
        const useProxy = d > dist;
        px.full.enabled = !useProxy;
        px.proxy.enabled = useProxy;
      });
    }
    let curLodDist = 55;

    /* ------------------------------------------------------------ camera */
    const camEnt = new pc.Entity("camera");
    const oc = spec.cameras.orbit_initial;
    camEnt.addComponent("camera", { fov: oc.fov_deg, nearClip: 0.1, farClip: 500, clearColorBuffer: true, clearColor: horizonColor });
    app.root.addChild(camEnt);
    const target = new pc.Vec3(...oc.target);
    const radius0 = Math.hypot(oc.position[0] - oc.target[0], oc.position[1] - oc.target[1], oc.position[2] - oc.target[2]) || Math.hypot(oc.position[0] - oc.target[0], oc.position[2] - oc.target[2]);
    let alpha = Math.atan2(oc.position[0] - oc.target[0], oc.position[2] - oc.target[2]);
    let beta = Math.acos((oc.position[1] - oc.target[1]) / radius0);
    let radius = Math.hypot(oc.position[0] - oc.target[0], oc.position[2] - oc.target[2]);
    function orbitUpdate() {
      camEnt.setPosition(target.x + radius * Math.sin(beta) * Math.sin(alpha),
                         target.y + radius * Math.cos(beta),
                         target.z + radius * Math.sin(beta) * Math.cos(alpha));
      camEnt.lookAt(target);
    }
    orbitUpdate();

    let mode = "orbit", dragging = false, lastX = 0, lastY = 0, dragStart = null;
    canvas.addEventListener("pointerdown", e => { dragging = true; lastX = e.clientX; lastY = e.clientY; dragStart = { x: e.clientX, y: e.clientY }; });
    window.addEventListener("pointerup", () => { dragging = false; dragStart = null; });
    canvas.addEventListener("pointermove", e => {
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
      if (mode === "orbit") {
        alpha -= dx * 0.005;
        beta = Math.max(0.15, Math.min(1.5, beta + dy * 0.005));
        orbitUpdate();
      } else {
        walkYaw += dx * 0.005;
        walkPitch = Math.max(-1.2, Math.min(1.2, walkPitch - dy * 0.005));
      }
    });
    canvas.addEventListener("wheel", e => {
      if (mode !== "orbit") return;
      e.preventDefault();
      radius = Math.max(oc.min_radius, Math.min(oc.max_radius, radius * (1 + Math.sign(e.deltaY) * 0.08)));
      orbitUpdate();
    }, { passive: false });

    /* walk */
    let walkYaw = spec.cameras.walk_initial.yaw_deg * Math.PI / 180, walkPitch = 0;
    const keys = {};
    window.addEventListener("keydown", e => keys[e.key.toLowerCase()] = true);
    window.addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);
    let walkFwd = 0;
    const btn = id => document.getElementById(id);
    btn("fwd").addEventListener("pointerdown", () => walkFwd = 1);
    btn("bwd").addEventListener("pointerdown", () => walkFwd = -1);
    window.addEventListener("pointerup", () => walkFwd = 0);

    function setMode(m) {
      mode = m;
      btn("mOrbit").classList.toggle("active", m === "orbit");
      btn("mWalk").classList.toggle("active", m === "walk");
      btn("mDrive").classList.toggle("active", m === "drive");
    }
    btn("mOrbit").onclick = () => setMode("orbit");
    btn("mWalk").onclick = () => setMode("walk");
    btn("mDrive").onclick = () => setMode("drive");

    /* ---------------------------------------------------------- vehicle */
    let aiMoving = true, carDir = 1, driveV = 0;
    const vx0 = spec.vehicle.start_position[0], vy = spec.vehicle.start_position[1], vz = spec.vehicle.start_position[2];
    const bounds = spec.vehicle.bounds_x, aiSpeed = spec.vehicle.speed_ms;
    const drv = spec.vehicle.drive;
    let carX = vx0;
    btn("vOn").onclick = () => { aiMoving = true; mark("vOn"); };
    btn("vOff").onclick = () => { aiMoving = false; mark("vOff"); };
    function mark(id) { ["pLow", "pBal", "pHigh", "pAuto", "vOn", "vOff"].forEach(i => btn(i).classList.remove("active")); btn(id).classList.add("active"); }
    function placeCar(x, spinDeg) {
      baseCar.forEach(b => {
        if (b.e.name === "vehicle_body") b.e.setPosition(x, vy, vz);
        else {
          b.e.setPosition(b.p.x - vx0 + x, b.p.y, b.p.z);
          const q = new pc.Quat().setFromEulerAngles(0, 0, spinDeg).mul(b.q);
          b.e.setRotation(q);
        }
      });
    }

    /* ------------------------------------------------------- selection */
    const selBox = document.getElementById("sel");
    let lastClickX = 0, lastClickY = 0;
    canvas.addEventListener("pointerdown", e => { lastClickX = e.clientX; lastClickY = e.clientY; });
    canvas.addEventListener("click", () => {
      if (mode !== "orbit") return;
      try {
        const cam = camEnt.camera;
        const mis = cityRoot.findComponents("render")
          .flatMap(r => r.meshInstances)
          .filter(mi => mi.node && /building_|vehicle_/.test(mi.node.name));
        /* PC 2.24.3 engine-only build has no camera.pick(); RUN-28 swallowed that with a
         * try/catch. RUN-31: try native pick, else screen-space nearest-center hit test
         * (documented prototype tap-target selection, equivalent intent). */
        let picked = null;
        try { picked = cam.pick(lastClickX, lastClickY, mis); } catch (e) { picked = null; }
        if (!picked) {
          /* Screen-space nearest-center hit test over entity-named render components
           * (mi.node names in this GLB are mesh-internal and do not always match the
           * entity names). worldToScreen z = view-space distance: positive = in front. */
          const comps = cityRoot.findComponents("render").filter(r => /building_|vehicle_/.test(r.entity.name));
          let bestD = 90, bestMi = null;   // 90 px tap radius
          comps.forEach(r => {
            if (!r.meshInstances.length || !r.meshInstances[0].aabb) return;
            const s = cam.worldToScreen(r.meshInstances[0].aabb.center);
            if (!(s.z > 0)) return;              // behind the camera
            const d = Math.hypot(s.x - lastClickX, s.y - lastClickY);
            if (d < bestD) { bestD = d; bestMi = r.meshInstances[0]; }
          });
          picked = bestMi;
        }
        if (picked && (picked.node || picked.material)) {
          const n = picked.node ? picked.node.name : "?";
          selBox.textContent = "Selected: " + (/building_(\d)/.exec(n) ? "Building " + n.match(/building_(\d)/)[1] : /vehicle/.test(n) ? "Vehicle" : n);
          selBox.style.display = "block";
          mis.forEach(mi => { if (!mi.__baseMat) mi.__baseMat = mi.material; mi.material = mi.__baseMat; });
          if (!picked.__baseMat) picked.__baseMat = picked.material;
          picked.material = picked.__baseMat.clone();
          picked.material.emissive = new pc.Color(0.8, 0.35, 0.1);
        } else {
          selBox.style.display = "none";
          mis.forEach(mi => { if (mi.__baseMat) mi.material = mi.__baseMat; });
        }
      } catch (e) { console.warn("pick unavailable:", e); }
    });

    /* --------------------------------------------------- profiles/quality */
    let profile = "balanced";
    function applyProfile(p) {
      profile = p;
      sunEnt.light.shadowMapResolution = p === "low" ? 512 : p === "balanced" ? 1024 : 2048;
      sunEnt.light.shadowType = p === "high" ? pc.SHADOW_PCF3 : pc.SHADOW_DEPTH;
      sunEnt.light.castShadows = p !== "low";
      sunEnt.light.update = true;
      const dpr = window.devicePixelRatio || 1;
      app.graphicsDevice.maxPixelRatio = p === "low" ? 1.0 : p === "balanced" ? Math.min(dpr, 1.5) : dpr;
      scene.toneMapping = p === "high" ? pc.TONEMAP_ACES : pc.TONEMAP_LINEAR;
      curLodDist = lodDist[p];
      app.applyCanvasResolution ? app.applyCanvasResolution() : app.resizeCanvas();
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
      if (p95 > budget * 1.15) {
        badWins++; goodWins = 0;
        if (badWins >= A.drop_after_consecutive_bad_windows && idx > 0) {
          const from = ORDER[idx];
          profile = ORDER[idx - 1]; applyProfile(profile);
          switchLog.push({ t: new Date().toISOString(), from, to: profile, p95_ms: +p95.toFixed(1), reason: "budget exceeded ×" + badWins });
          setBanner(`Profile switched to ${profile.toUpperCase()} — p95 ${p95.toFixed(0)}ms > budget ${budget}ms`);
          badWins = 0;
        }
      } else if (p95 < budget * 0.7) {
        goodWins++; badWins = 0;
        if (goodWins >= A.raise_after_consecutive_good_windows && idx < ORDER.length - 1) {
          const from = ORDER[idx];
          profile = ORDER[idx + 1]; applyProfile(profile);
          switchLog.push({ t: new Date().toISOString(), from, to: profile, p95_ms: +p95.toFixed(1), reason: "stable ×" + goodWins });
          setBanner(`Profile raised to ${profile.toUpperCase()} — stable window`);
          goodWins = 0;
        }
      } else { badWins = 0; goodWins = 0; }
      winFrames = [];
    }

    btn("pLow").onclick = () => { autoMode = false; applyProfile("low"); mark("pLow"); };
    btn("pBal").onclick = () => { autoMode = false; applyProfile("balanced"); mark("pBal"); };
    btn("pHigh").onclick = () => { autoMode = false; applyProfile("high"); mark("pHigh"); };
    btn("pAuto").onclick = () => { autoMode = true; badWins = goodWins = 0; runElapsed = 0; mark("pAuto"); setBanner("Auto adaptive mode enabled (prototype)"); };
    applyProfile("balanced");

    /* ------------------------------------------------- input latency probe */
    let lastInputT = null, lastInputLatency = null;
    ["pointerdown", "pointermove", "pointerup"].forEach(t => canvas.addEventListener(t, () => { lastInputT = performance.now(); }, { passive: true }));

    /* ---------------------------------------------------- instrumentation */
    const frameTimes = [];
    const bench = {
      engine: "PlayCanvas 2.24.3 (RUN-31)",
      profile: () => profile,
      renderer: null,
      frames: frameTimes,
      loadMs,
      resetStats: () => { frameTimes.length = 0; },
      frameCount: () => frameTimes.length,
      lodProxies: () => proxies.length,
      lodActive: () => proxies.filter(p => p.proxy.enabled).length,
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
      triangles: () => {
        let t = 0;
        const seen = new Set();
        app.scene.layers.layerList.forEach(L => L.meshInstances.forEach(mi => {
          if (mi.visible && mi.mesh && !seen.has(mi.mesh)) {
            seen.add(mi.mesh);
            let n = 0;
            const prims = mi.mesh.primitive;
            if (Array.isArray(prims)) prims.forEach(pr => { n += pr.count || 0; });
            else if (mi.mesh.indexBuffer && mi.mesh.indexBuffer.numIndices) n = mi.mesh.indexBuffer.numIndices;
            t += n / 3;
          }
        }));
        return t;
      },
      drawCalls: () => app.graphicsDevice._drawCallsPerFrame ?? null,
      activeMeshes: () => {
        let c = 0;
        const seen = new Set();
        app.scene.layers.layerList.forEach(L => L.meshInstances.forEach(mi => {
          if (mi.visible && !seen.has(mi.mesh)) { seen.add(mi.mesh); c++; }
        }));
        return c;
      },
      heapMB: () => performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
      inputLatencyMs: () => lastInputLatency,
      pickPoint: () => {
        try {
          const renders = cityRoot.findComponents("render").filter(r => /building_1_walls/.test(r.entity.name));
          if (!renders.length || !renders[0].meshInstances.length) return null;
          const aabb = renders[0].meshInstances[0].aabb;
          const s = camEnt.camera.worldToScreen(aabb.center);   // returns screen-space Vec3 (px, top-left origin)
          return { x: s.x, y: s.y };
        } catch (e) { return null; }
      },
    };
    window.__bench = bench;
    try {
      const gl = canvas.getContext("webgl2");
      const dbg = gl && gl.getExtension("WEBGL_debug_renderer_info");
      bench.renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : (gl ? "unknown" : null);
    } catch (e) {}

    const statsEl = document.getElementById("stats");
    const diagEl = document.getElementById("diag");
    let fpsAcc = 0, frames = 0, lastFrameNow = performance.now();

    /* --------------------------------------------------------- main loop */
    app.on("update", dtMs => {
      const dt = dtMs;
      const now = performance.now();
      frameTimes.push(now - lastFrameNow);
      lastFrameNow = now;
      if (frameTimes.length > 2000) frameTimes.splice(0, frameTimes.length - 2000);

      if (mode === "drive") {
        let throttle = 0, steer = 0;
        if (dragStart && dragging) {
          const dyNow = dragStart.y - lastY, dxNow = dragStart.x - lastX;
          throttle = (keys["w"] ? 1 : 0) - (keys["s"] ? 1 : 0) + dyNow * 0.02;
          steer = (keys["a"] ? 1 : 0) - (keys["d"] ? 1 : 0) + dxNow * 0.01;
        } else {
          throttle = (keys["w"] ? 1 : 0) - (keys["s"] ? 1 : 0);
          steer = (keys["a"] ? 1 : 0) - (keys["d"] ? 1 : 0);
        }
        driveV += throttle * drv.accel_ms2 * dt;
        driveV = Math.max(-drv.max_speed_ms / 2, Math.min(drv.max_speed_ms, driveV));
        if (!throttle) driveV = Math.abs(driveV) < 0.05 ? 0 : driveV * (1 - 2 * dt);
        carX += driveV * dt + steer * 6 * dt;
        carX = Math.max(bounds[0], Math.min(bounds[1], carX));
        aiMoving = false;
        placeCar(carX, (carX - vx0) / 0.36 * 180 / Math.PI);
      } else if (aiMoving) {
        carX += carDir * aiSpeed * dt;
        if (carX > bounds[1]) { carX = bounds[1]; carDir = -1; }
        if (carX < bounds[0]) { carX = bounds[0]; carDir = 1; }
        placeCar(carX, (carX - vx0) / 0.36 * 180 / Math.PI);
      }
      if (mode === "walk") {
        const sp = spec.cameras.walk_initial.speed * dt;
        const mv = (keys["w"] ? 1 : 0) - (keys["s"] ? 1 : 0) + walkFwd;
        const st = (keys["a"] ? 1 : 0) - (keys["d"] ? 1 : 0);
        camEnt.setPosition(
          camEnt.getPosition().x + (Math.sin(walkYaw) * mv + Math.sin(walkYaw + Math.PI / 2) * -st) * sp,
          spec.cameras.walk_initial.eye_height,
          camEnt.getPosition().z + (Math.cos(walkYaw) * mv + Math.cos(walkYaw + Math.PI / 2) * -st) * sp);
        camEnt.setEulerAngles(walkPitch * 180 / Math.PI, walkYaw * 180 / Math.PI, 0);
      }
      updateLod(curLodDist);

      frames++; fpsAcc += dt;
      if (lastInputT != null) { lastInputLatency = now - lastInputT; lastInputT = null; }
      adaptiveTick(dt * 1000);
      if (fpsAcc > 0.5) {
        const s = bench.stats();
        statsEl.textContent = `FPS ${s.avg_fps.toFixed(1)} | frame ${s.median_ms ? s.median_ms.toFixed(1) : "?"}ms | tris ${Math.round(bench.triangles()).toLocaleString()} | ${profile}${autoMode ? " (auto)" : ""}`;
        const dc = bench.drawCalls(), hp = bench.heapMB(), il = bench.inputLatencyMs();
        diagEl.textContent =
          `engine   ${bench.engine}\n` +
          `profile  ${profile}${autoMode ? " / adaptive" : ""} (budget p95 ≤ ${spec.profiles[profile].p95_frame_budget_ms}ms)\n` +
          `draws    ${dc ?? "n/a"}   tris ${Math.round(bench.triangles()).toLocaleString()}\n` +
          `p95     ${s.p95_ms != null ? s.p95_ms.toFixed(1) + " ms" : "—"}   long>50ms ${s.long_frames_gt50ms}\n` +
          `load    ${loadMs.toFixed(0)} ms (asset import; not full navigation)\n` +
          `meshes   ${bench.activeMeshes()}  LOD proxies ${bench.lodProxies()} (${bench.lodActive()} active)\n` +
          `heap     ${hp != null ? hp + " MB" : "unavailable"}\n` +
          `latency  ${il != null ? il.toFixed(1) + " ms (page-internal)" : "—"}\n` +
          `switches ${switchLog.length}`;
        fpsAcc = 0;
      }
    });
    bench.ready = true;
    window.__pc = { app, camEnt, cityRoot, scene };
    const throttleMs = Number(new URLSearchParams(location.search).get("throttle") || 0);
    if (throttleMs > 0) {
      app.autoRender = false;
      let lastT = performance.now();
      setInterval(() => {
        const now = performance.now();
        const dt = Math.min(0.1, (now - lastT) / 1000);
        lastT = now;
        app.update(dt); app.render();
      }, throttleMs);
    } else {
      app.start();
    }
  }).catch(err => {
    console.error(err);
    document.getElementById("stats").textContent = "FAILED: " + err;
  });
})();
