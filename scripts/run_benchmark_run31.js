/* RUN-31 — reproducible benchmark harness (Playwright + headless Chromium/SwiftShader).
 * RUN-33 v2 — isolated 8 s sampling window, per-run harness version, timestamped
 * console/request events, and frame-count instrumentation.
 *
 * HONESTY NOTES (must stay in every report):
 *  - Software rasterizer (SwiftShader). FPS/frame numbers are NOT device-representative.
 *  - Relative metrics (payload, draw calls, triangles, load, heap, errors) are real
 *    measurements of THIS environment.
 *  - No physical Redmi A1 or any handheld device was tested here.
 *  - Wonderland Engine is NOT included: it cannot run without its desktop editor
 *    (docs/PHASE3_WONDERLAND_LIMITATION.md — unchanged, not bypassed).
 *
 * Reproduce:
 *   node scripts/run_benchmark_run31.js              (all engines, spawns server on :8941)
 *   node scripts/run_benchmark_run31.js babylon      (single engine — sandbox-safe chunk)
 *   node scripts/run_benchmark_run31.js playcanvas
 *   node scripts/run_benchmark_run31.js --overwrite   (only after preserving/backing up old results)
 */
const path = require("path");
process.env.NODE_PATH = "/home/z/.npm-global/lib/node_modules";
require("module").Module._initPaths();
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");

const ROOT = path.join(__dirname, "..");
const RESULTS = path.join(ROOT, "benchmark", "results");
const SHOTS = path.join(ROOT, "benchmark", "screenshots", "run31");
const PORT = 8941;
const BASE = `http://127.0.0.1:${PORT}`;
const HARNESS_VERSION = "run31-v2-2026-12-31";
const ENGINES = [
  { id: "babylon", name: "Babylon.js 9.33.0", url: "/engines/babylon/run31.html" },
  { id: "playcanvas", name: "PlayCanvas 2.24.3", url: "/engines/playcanvas/run31.html" },
];
const PROFILES = { low: "#pLow", balanced: "#pBal", high: "#pHigh" };
const REPS = 3;
const SAMPLE_WINDOW_S = 8;
const SAMPLE_TICKS = 4;
/* Sandbox-safe chunking: run ONE engine per invocation if an id is passed. */
const args = process.argv.slice(2);
const flags = new Set(args.filter(a => a.startsWith("--")));
const OVERWRITE = flags.has("--overwrite");
const ONLY = args.filter(a => !a.startsWith("-"));
const ENGINES_TO_RUN = ONLY.length ? ENGINES.filter(e => ONLY.includes(e.id)) : ENGINES;

function median(a) { const s = [...a].filter(v => v != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; }

function serve() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]);
    if (p === "/") p = "/index.html";
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end("not found"); return;
    }
    const ext = path.extname(file);
    const mime = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".glb": "model/gltf-binary", ".md": "text/markdown" }[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": mime });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(res => server.listen(PORT, "127.0.0.1", () => res(server)));
}

async function openReady(page, url) {
  const t0 = Date.now();
  await page.goto(url, { waitUntil: "domcontentloaded" });
  let ready = false, readyErr = null;
  try {
    await page.waitForFunction("window.__bench && window.__bench.ready === true", null, { timeout: 30000 });
    ready = true;
  } catch (e) { readyErr = String(e).slice(0, 200); }
  return { ready, readyErr, navMs: Date.now() - t0 };
}

async function scenario(page, { rep, engId, profile }) {
  const out = {};
  const size = page.viewportSize();

  /* --- camera movement: scripted orbit drag --- */
  await page.mouse.move(size.width / 2, size.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(size.width / 2 + i * 8, size.height / 2 + i * 3);
  await page.mouse.up();
  await page.waitForTimeout(300);
  const lat1 = await page.evaluate(() => window.__bench.inputLatencyMs());
  out.camera_drag_input_latency_ms = lat1 == null ? null : +lat1.toFixed(1);

  /* --- object interaction: click the projected building_1 center, check selection --- */
  const pp = await page.evaluate(() => (window.__bench.pickPoint ? window.__bench.pickPoint() : null)).catch(() => null);
  if (pp && pp.x > 0 && pp.y > 0 && pp.x < size.width && pp.y < size.height) {
    await page.mouse.click(Math.round(pp.x), Math.round(pp.y));
  } else {
    await page.mouse.click(size.width / 2, size.height / 2);   // fallback, recorded as such
  }
  out.pick_point = pp || "fallback-center";
  await page.waitForTimeout(400);
  out.selection_visible = await page.evaluate(() => {
    const s = document.getElementById("sel");
    return s ? s.style.display === "block" && s.textContent.includes("Selected:") : false;
  });
  out.selection_text = await page.evaluate(() => (document.getElementById("sel") || {}).textContent || null);

  /* --- sustained rendering + memory sampling: isolated 8 s window --- */
  if (await page.evaluate(() => !!(window.__bench && window.__bench.resetStats))) {
    await page.evaluate(() => window.__bench.resetStats());
  }
  const heapSamples = [];
  heapSamples.push(await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : null));
  const tickMs = SAMPLE_WINDOW_S * 1000 / SAMPLE_TICKS;
  for (let i = 1; i < SAMPLE_TICKS; i++) {
    await page.waitForTimeout(tickMs);
    heapSamples.push(await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : null));
  }
  await page.waitForTimeout(tickMs);
  heapSamples.push(await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : null));

  const metrics = await page.evaluate(() => {
    const b = window.__bench;
    return {
      engine: b.engine, profile: b.profile(), loadMs: Math.round(b.loadMs),
      stats: b.stats(), triangles: Math.round(b.triangles()), activeMeshes: b.activeMeshes(),
      drawCalls: b.drawCalls(), renderer: b.renderer,
      lodProxies: b.lodProxies(), lodActive: b.lodActive(),
      frameSamples: b.frameCount ? b.frameCount() : null,
      jsHeapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    };
  });
  out.metrics = metrics;
  out.sample_window_ms = SAMPLE_WINDOW_S * 1000;
  out.heap_mb = heapSamples.filter(v => v != null).map(v => +(v / 1048576).toFixed(1));
  out.heap_growth_mb = heapSamples.every(v => v != null) ? +((heapSamples[heapSamples.length - 1] - heapSamples[0]) / 1048576).toFixed(1) : null;

  if (rep === 1) await page.screenshot({ path: path.join(SHOTS, `${engId}_${profile}.png`) });
  return out;
}

function eng_of(id) { return ENGINES.find(e => e.id === id).id; }

async function main() {
  const rawDir = path.join(RESULTS, "raw_run31");
  const existingEvidence = fs.existsSync(rawDir) && fs.readdirSync(rawDir).some(f => f.endsWith(".json"));
  if (existingEvidence && !OVERWRITE) {
    console.error("REFUSING TO OVERWRITE existing RUN-31 evidence.");
    console.error("Preserve/back up the old results first, then re-run with --overwrite, or use a new output directory.");
    process.exit(1);
  }
  fs.mkdirSync(rawDir, { recursive: true });
  fs.mkdirSync(SHOTS, { recursive: true });
  const server = await serve();

  const browser = await chromium.launch({
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-gpu-driver-bug-workarounds"],
  });
  const envPage = await browser.newPage();
  await envPage.goto(BASE + ENGINES[0].url, { waitUntil: "domcontentloaded" });
  const envInfo = await envPage.evaluate(() => ({
    webgl2: !!document.createElement("canvas").getContext("webgl2"),
    webgpu: !!navigator.gpu,
    ua: navigator.userAgent,
    heap_api: !!performance.memory,
  }));
  await envPage.close();

  const all = {
    harness_version: HARNESS_VERSION,
    sample_window_ms: SAMPLE_WINDOW_S * 1000,
    environment: envInfo,
    evidence_class: "HEADLESS-SIMULATED (SwiftShader software rasterizer)",
    runs: {}
  };

  for (const eng of ENGINES_TO_RUN) {
    all.runs[eng.id] = {};
    for (const [profile, btnSel] of Object.entries(PROFILES)) {
      const reps = [];
      for (let rep = 1; rep <= REPS; rep++) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
        const consoleErrors = [], failedRequests = [], consoleEvents = [], failedRequestEvents = [];
        page.on("console", m => {
          if (m.type() === "error") {
            const text = m.text().slice(0, 300);
            consoleErrors.push(text);
            consoleEvents.push({ t: new Date().toISOString(), text, type: m.type() });
          }
        });
        page.on("pageerror", e => {
          const text = "pageerror: " + String(e).slice(0, 300);
          consoleErrors.push(text);
          consoleEvents.push({ t: new Date().toISOString(), text, type: "pageerror" });
        });
        page.on("requestfailed", r => {
          const failure = r.failure ? r.failure() : null;
          const entry = { t: new Date().toISOString(), url: r.url(), failure: failure ? failure.errorText : null };
          failedRequestEvents.push(entry);
          failedRequests.push(entry.url + (entry.failure ? ` (${entry.failure})` : ""));
        });
        page.on("response", r => {
          if (r.status() >= 400) {
            const entry = { t: new Date().toISOString(), url: r.url(), status: r.status() };
            failedRequestEvents.push(entry);
            failedRequests.push(`${r.status()} ${r.url()}`);
          }
        });

        const cold = await openReady(page, BASE + eng.url);
        let warmMs = null;
        await page.reload({ waitUntil: "domcontentloaded" });
        const t1 = Date.now();
        try { await page.waitForFunction("window.__bench && window.__bench.ready === true", null, { timeout: 30000 }); warmMs = Date.now() - t1; } catch (e) {}

        await page.click(btnSel, { timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(500);

        const sc = await scenario(page, { rep, engId: eng.id, profile }).catch(e => ({ error: String(e).slice(0, 300) }));

        /* --- recovery: leave scene, re-enter, reload --- */
        await page.goto("about:blank");
        const reenter = await openReady(page, BASE + eng.url);
        await page.reload({ waitUntil: "domcontentloaded" });
        const reload2 = await openReady(page, BASE + eng.url);

        const assets = await page.evaluate(async () => {
          const entries = performance.getEntriesByType("resource");
          return {
            resourceEntries: entries.length,
            transferredBytes: entries.reduce((s, e) => s + (e.transferSize || 0), 0),
            jsBytes: entries.filter(e => e.name.endsWith(".js")).reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0),
            glbBytes: entries.filter(e => e.name.includes(".glb")).reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0),
          };
        });

        await page.close();
        const runRec = {
          rep, profile,
          harness_version: HARNESS_VERSION,
          sample_window_ms: sc.sample_window_ms ?? null,
          coldMs: cold.navMs, warmMs, reenterMs: reenter.navMs, reloadMs: reload2.navMs,
          ready: cold.ready && reenter.ready && reload2.ready, readyErr: cold.readyErr || reenter.readyErr || reload2.readyErr,
          scenario: sc, assets,
          consoleErrors: consoleErrors.slice(0, 10), failedRequests: failedRequests.slice(0, 10),
          consoleEvents: consoleEvents.slice(0, 10), failedRequestEvents: failedRequestEvents.slice(0, 10),
          console_error_count: consoleErrors.length,
          failed_request_count: failedRequests.length,
        };
        reps.push(runRec);
        fs.writeFileSync(path.join(RESULTS, "raw_run31", `${eng.id}_${profile}_rep${rep}.json`), JSON.stringify(runRec, null, 2));
        const m = sc.metrics || {};
        console.log(`[${eng.id}/${profile} rep${rep}] cold=${runRec.coldMs}ms fps=${(m.stats||{}).avg_fps?.toFixed(2)} dc=${m.drawCalls} tris=${m.triangles} sel=${sc.selection_visible} heapΔ=${sc.heap_growth_mb}MB`);
      }

      const ok = reps.filter(r => r.ready && r.scenario.metrics);
      all.runs[eng.id][profile] = {
        reps: reps.length, ready_reps: ok.length,
        cold_ms: { median: median(ok.map(r => r.coldMs)), all: ok.map(r => r.coldMs) },
        warm_ms: { median: median(ok.map(r => r.warmMs)), all: ok.map(r => r.warmMs) },
        reenter_ms: { median: median(ok.map(r => r.reenterMs)) },
        avg_fps: { median: median(ok.map(r => r.scenario.metrics.stats.avg_fps)), all: ok.map(r => r.scenario.metrics.stats.avg_fps) },
        median_frame_ms: { median: median(ok.map(r => r.scenario.metrics.stats.median_ms)) },
        p95_frame_ms: { median: median(ok.map(r => r.scenario.metrics.stats.p95_ms)) },
        long_frames_gt50ms: { median: median(ok.map(r => r.scenario.metrics.stats.long_frames_gt50ms)) },
        draw_calls: { median: median(ok.map(r => r.scenario.metrics.drawCalls)) },
        triangles: { median: median(ok.map(r => r.scenario.metrics.triangles)) },
        lod_proxies: ok[0]?.scenario.metrics.lodProxies ?? null,
        selection_ok_reps: ok.filter(r => r.scenario.selection_visible).length,
        camera_input_latency_ms: { median: median(ok.map(r => r.scenario.camera_drag_input_latency_ms)) },
        js_heap_mb: { median: median(ok.map(r => r.scenario.metrics.jsHeapMB)) },
        heap_growth_mb: { median: median(ok.map(r => r.scenario.heap_growth_mb)) },
        js_bytes: { median: median(ok.map(r => r.assets.jsBytes)) },
        glb_bytes: { median: median(ok.map(r => r.assets.glbBytes)) },
        console_errors: reps.flatMap(r => r.consoleErrors).slice(0, 10),
        failed_requests: reps.flatMap(r => r.failedRequests).slice(0, 10),
        console_error_count: reps.reduce((n, r) => n + (r.console_error_count || 0), 0),
        failed_request_count: reps.reduce((n, r) => n + (r.failed_request_count || 0), 0),
      };
    }

    /* ---- adaptive auto-mode demonstration (1 run per engine) ---- */
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const ce = [], fr = [];
    page.on("console", m => { if (m.type() === "error") ce.push(m.text().slice(0, 200)); });
    page.on("pageerror", e => ce.push("pageerror: " + String(e).slice(0, 200)));
    page.on("requestfailed", r => fr.push(r.url()));
    const cold = await openReady(page, BASE + eng.url);
    await page.click("#pAuto", { timeout: 5000 }).catch(() => {});
    for (let i = 0; i < 9; i++) {
      await page.mouse.move(640, 360); await page.mouse.down();
      for (let k = 1; k <= 8; k++) await page.mouse.move(640 + k * 6, 360);
      await page.mouse.up();
      await page.waitForTimeout(4800);
    }
    const adaptive = await page.evaluate(() => ({
      final_profile: window.__bench.profile(),
      switches: window.__bench.switches(),
      stats: window.__bench.stats(),
      lodActive: window.__bench.lodActive(),
    }));
    await page.screenshot({ path: path.join(SHOTS, `${eng.id}_adaptive_final.png`) });
    await page.close();
    all.runs[eng.id].adaptive_auto_demo = {
      ready: cold.ready,
      harness_version: HARNESS_VERSION,
      demo_duration_s: 43.2,
      evidence_class: "HEADLESS-SIMULATED",
      final_profile: adaptive.final_profile,
      switches: adaptive.switches,
      p95_ms_after: adaptive.stats.p95_ms,
      console_errors: ce.slice(0, 6),
      failed_requests: fr.slice(0, 6),
      console_error_count: ce.length,
      failed_request_count: fr.length,
    };
    console.log(`[${eng.id}/adaptive] final=${adaptive.final_profile} switches=${adaptive.switches.length}`);
  }

  all.software_renderer_warning =
    "All measurements come from headless Chromium on SwiftShader (software rasterizer). " +
    "They are real measurements of THIS environment, not of any physical device. " +
    "Redmi A1 (or any handheld): NOT TESTED.";
  const outfile = ONLY.length
    ? path.join(RESULTS, `benchmark_summary_run31_${ONLY[0]}.json`)
    : path.join(RESULTS, "benchmark_summary_run31.json");
  fs.writeFileSync(outfile, JSON.stringify(all, null, 2));
  await browser.close();
  server.close();
  console.log("WROTE " + path.basename(outfile));
}

main().catch(e => { console.error("HARNESS FAILURE:", e); process.exit(1); });
