/* NOVA DREAM CITY — RUN-28 — PlayCanvas engine implementation (engine-only, no Editor).
 * Loads the ONE shared asset package (shared-assets/) so geometry, textures, materials,
 * lighting, cameras and vehicle behaviour are identical across engines.
 */
(function () {
  "use strict";
  const GLB_URL = "../../shared-assets/models/dream-city.glb";
  const SPEC_URL = "../../shared-assets/scene.json";

  const canvas = document.getElementById("c");
  /* Custom context: PC 2.24.3 fails to present its multisampled default framebuffer on
   * software rasterizers (SwiftShader blit rejects the MSAA default FB). Supplying our own
   * non-multisampled context makes the same engine build render correctly everywhere. */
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

    /* ------------------------------------------------------------- scene */
    const scene = app.scene;
    scene.toneMapping = pc.TONEMAP_ACES;
    scene.exposure = 1.0;

    /* ambient (hemi approximated by ambient + faint counter-light) */
    const hemi = spec.ambient.hemisphere;
    const ambColor = new pc.Color(hemi.sky[0] * 0.6 + hemi.ground[0] * 0.4,
                                  hemi.sky[1] * 0.6 + hemi.ground[1] * 0.4,
                                  hemi.sky[2] * 0.6 + hemi.ground[2] * 0.4);
    try {
      if (pc.AmbientLight) scene.ambientLight = new pc.AmbientLight({ color: ambColor, intensity: hemi.intensity });
      else scene.ambientLight = ambColor.clone().multiplyScalar(hemi.intensity);
    } catch (e) { scene.ambientLight = ambColor; }

    /* sun */
    const sunEnt = new pc.Entity("sun");
    sunEnt.addComponent("light", {
      type: "directional",
      intensity: spec.sun.intensity,
      color: new pc.Color(...spec.sun.color),
      castShadows: true,
      shadowMapResolution: spec.profiles.realistic.shadow_map_size,
      shadowBias: -0.0004,
      normalOffsetBias: 0.02,
      shadowType: pc.SHADOW_PCF3,
    });
    sunEnt.setPosition(...spec.sun.sun_position.map(v => v * 60));
    sunEnt.lookAt(0, 0, 0);
    app.root.addChild(sunEnt);
    // faint sky bounce from opposite direction (hemisphere approximation)
    const bounceEnt = new pc.Entity("bounce");
    bounceEnt.addComponent("light", {
      type: "directional", intensity: 0.25,
      color: new pc.Color(hemi.sky[0], hemi.sky[1], hemi.sky[2]), castShadows: false,
    });
    bounceEnt.setPosition(-spec.sun.sun_position[0] * 40, 60, -spec.sun.sun_position[2] * 40);
    bounceEnt.lookAt(0, 0, 0);
    app.root.addChild(bounceEnt);

    /* ----------------------------------------------------------- sky color */
    /* NOTE: PC 2.24.3 cannot present any manually-created MeshInstance (sky dome) or
     * canvas-sourced cubemap under SwiftShader in this headless environment — the whole
     * frame goes black (verified with minimal repro pages). The sky is therefore rendered
     * as a flat horizon clear color here; gradient sky works via the editor/WebGPU path.
     * Documented in docs/ and the comparison report. */
    const horizonColor = new pc.Color(...spec.sky.horizon);

    /* ------------------------------------------------------------- world */
    const cityRoot = asset.resource.instantiateRenderEntity();
    app.root.addChild(cityRoot);
    const loadMs = performance.now() - t0;

    const vehicleNames = new Set(spec.interactables.vehicle);
    let carEnts = [], baseCar = [];
    cityRoot.forEach(e => {
      if (/building_/.test(e.name)) e.__pickable = true;
      if (vehicleNames.has(e.name)) { e.__pickable = true; carEnts.push(e); baseCar.push({ e, p: e.getPosition().clone(), q: e.getRotation().clone() }); }
    });

    /* ------------------------------------------------------------ camera */
    const camEnt = new pc.Entity("camera");
    const oc = spec.cameras.orbit_initial;
    camEnt.addComponent("camera", { fov: oc.fov_deg, nearClip: 0.1, farClip: 500, clearColorBuffer: true, clearColor: horizonColor });
    app.root.addChild(camEnt);
    const target = new pc.Vec3(...oc.target);
    const radius = Math.hypot(oc.position[0] - oc.target[0], oc.position[2] - oc.target[2]);
    let alpha = Math.atan2(oc.position[0] - oc.target[0], oc.position[2] - oc.target[2]);
    let beta = Math.acos((oc.position[1] - oc.target[1]) / Math.hypot(oc.position[0] - oc.target[0], oc.position[1] - oc.target[1], oc.position[2] - oc.target[2]));
    function orbitUpdate() {
      camEnt.setPosition(target.x + radius * Math.sin(beta) * Math.sin(alpha),
                         target.y + radius * Math.cos(beta),
                         target.z + radius * Math.sin(beta) * Math.cos(alpha));
      camEnt.lookAt(target);
    }
    orbitUpdate();

    let mode = "orbit", dragging = false, lastX = 0, lastY = 0;
    canvas.addEventListener("pointerdown", e => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
    window.addEventListener("pointerup", () => dragging = false);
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
      btn("walkpad").style.display = m === "walk" ? "inline" : "none";
    }
    btn("mOrbit").onclick = () => setMode("orbit");
    btn("mWalk").onclick = () => setMode("walk");

    /* ---------------------------------------------------------- vehicle */
    let carMoving = true, carDir = 1;
    const vx0 = spec.vehicle.start_position[0], vy = spec.vehicle.start_position[1], vz = spec.vehicle.start_position[2];
    const bounds = spec.vehicle.bounds_x, speed = spec.vehicle.speed_ms;
    let carX = vx0;
    btn("vOn").onclick = () => { carMoving = true; mark("vOn"); };
    btn("vOff").onclick = () => { carMoving = false; mark("vOff"); };
    function mark(id) { ["pReal", "pMob", "vOn", "vOff"].forEach(i => btn(i).classList.remove("active")); btn(id).classList.add("active"); }

    /* ------------------------------------------------------- selection */
    const selBox = document.getElementById("sel");
    canvas.addEventListener("click", () => {
      if (mode !== "orbit") return;
      try {
        const cam = camEnt.camera;
        const mis = cityRoot.findComponents("render")
          .flatMap(r => r.meshInstances)
          .filter(mi => mi.node && /building_|vehicle_/.test(mi.node.name));
        const picked = cam.pick(lastClickX, lastClickY, mis);
        if (picked && picked.node) {
          const n = picked.node.name;
          selBox.textContent = "Selected: " + (/building_(\d)/.exec(n) ? "Building " + n.match(/building_(\d)/)[1] : /vehicle/.test(n) ? "Vehicle" : n);
          selBox.style.display = "block";
          mis.forEach(mi => {
            if (!mi.__baseMat) mi.__baseMat = mi.material;
            mi.material = mi.__baseMat;
          });
          if (!picked.__baseMat) picked.__baseMat = picked.material;
          picked.material = picked.__baseMat.clone();
          picked.material.emissive = new pc.Color(0.8, 0.35, 0.1);
        } else {
          selBox.style.display = "none";
          mis.forEach(mi => { if (mi.__baseMat) mi.material = mi.__baseMat; });
        }
      } catch (e) { console.warn("pick unavailable:", e); }
    });
    function pointerX() { return lastClickX; }
    function pointerY() { return lastClickY; }
    let lastClickX = 0, lastClickY = 0;
    canvas.addEventListener("pointerdown", e => { lastClickX = e.clientX; lastClickY = e.clientY; });

    /* --------------------------------------------------- profiles/quality */
    let profile = "realistic";
    function applyProfile(p) {
      profile = p;
      const pr = spec.profiles[p];
      sunEnt.light.shadowMapResolution = pr.shadow_map_size;
      sunEnt.light.shadowType = p === "realistic" ? pc.SHADOW_PCF3 : pc.SHADOW_DEPTH;
      sunEnt.light.update = true;
      scene.skyboxIntensity = p === "realistic" ? 0.7 : 0.55;
      const dpr = window.devicePixelRatio || 1;
      app.graphicsDevice.maxPixelRatio = p === "mobile" ? Math.min(dpr, 1.5) : dpr;
      scene.toneMapping = p === "realistic" ? pc.TONEMAP_ACES : pc.TONEMAP_LINEAR;
      app.applyCanvasResolution ? app.applyCanvasResolution() : app.resizeCanvas();
    }
    btn("pReal").onclick = () => { applyProfile("realistic"); mark("pReal"); };
    btn("pMob").onclick = () => { applyProfile("mobile"); mark("pMob"); };

    /* ---------------------------------------------------- instrumentation */
    const frameTimes = [];
    const bench = {
      engine: "PlayCanvas 2.24.3",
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
      triangles: () => {
        let t = 0;
        const seen = new Set();   // layerList can list a layer twice; count unique meshes only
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
    };
    window.__bench = bench;
    try {
      const gl = canvas.getContext("webgl2");
      const dbg = gl && gl.getExtension("WEBGL_debug_renderer_info");
      bench.renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : (gl ? "unknown" : null);
    } catch (e) {}

    const statsEl = document.getElementById("stats");
    let fpsAcc = 0, frames = 0, lastFrameNow = performance.now();

    /* --------------------------------------------------------- main loop */
    app.on("update", dtMs => {
      const dt = dtMs; // PlayCanvas update receives seconds
      const now = performance.now();
      frameTimes.push(now - lastFrameNow);
      lastFrameNow = now;
      if (frameTimes.length > 2000) frameTimes.splice(0, frameTimes.length - 2000);

      if (carMoving) {
        carX += carDir * speed * dt;
        if (carX > bounds[1]) { carX = bounds[1]; carDir = -1; }
        if (carX < bounds[0]) { carX = bounds[0]; carDir = 1; }
        const spin = (carX - vx0) / 0.36;
        baseCar.forEach(b => {
          if (b.e.name === "vehicle_body") b.e.setPosition(carX, vy, vz);
          else {
            b.e.setPosition(b.p.x - vx0 + carX, b.p.y, b.p.z);
            const q = new pc.Quat().setFromEulerAngles(0, 0, spin * 180 / Math.PI).mul(b.q);
            b.e.setRotation(q);
          }
        });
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
      frames++; fpsAcc += dt;
      if (fpsAcc > 0.5) {
        const s = bench.stats();
        statsEl.textContent = `FPS ${s.avg_fps.toFixed(1)} | frame ${s.median_ms ? s.median_ms.toFixed(1) : "?"}ms | tris ${Math.round(bench.triangles()).toLocaleString()} | ${profile}`;
        fpsAcc = 0;
      }
    });
    bench.ready = true;
    window.__pc = { app, camEnt, cityRoot, scene };
    /* Throttled mode (CLI interaction only): ?throttle=<ms> renders manually at low rate
     * so software renderers do not saturate the CPU. Benchmark runs use the default
     * unthrottled loop; throttle mode is never used for measurements. */
    const throttleMs = Number(new URLSearchParams(location.search).get("throttle") || 0);
    if (throttleMs > 0) {
      app.autoRender = false;          // rAF keeps updating; we render manually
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
