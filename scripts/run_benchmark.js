/* RUN-28 PHASE 5 — reproducible benchmark harness (Playwright + headless Chromium/SwiftShader).
 *
 * HONESTY NOTES (must stay in every report):
 *  - This harness runs on a SOFTWARE rasterizer (SwiftShader) in a headless Linux sandbox.
 *    Absolute FPS numbers are NOT representative of any physical device.
 *  - Relative comparisons (payload size, draw calls, tri counts, load time, error behaviour)
 *    are real measurements of this environment.
 *  - No physical Redmi A1 or any handheld device was tested here.
 */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const RESULTS = path.join(ROOT, "benchmark", "results");
const SHOTS = path.join(ROOT, "benchmark", "screenshots");
const BASE = "http://127.0.0.1:8931";
const ENGINES = [
  { id: "babylon", name: "Babylon.js 9.33.0", url: "/engines/babylon/index.html" },
  { id: "playcanvas", name: "PlayCanvas 2.24.3", url: "/engines/playcanvas/index.html" },
];
const PROFILES = ["realistic", "mobile"];
const REPS = 3;
const SAMPLE_SECONDS = 8;

function median(a) { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }

async function main() {
  fs.mkdirSync(path.join(RESULTS, "raw"), { recursive: true });
  fs.mkdirSync(SHOTS, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-gpu-driver-bug-workarounds"],
  });
  const envInfo = await browser.newPage().then(async p => {
    await p.goto(BASE + "/engines/babylon/index.html", { waitUntil: "domcontentloaded" });
    const info = await p.evaluate(() => ({
      webgl2: !!document.createElement("canvas").getContext("webgl2"),
      webgpu: !!navigator.gpu,
      ua: navigator.userAgent,
      heap_api: !!performance.memory,
    }));
    await p.close();
    return info;
  });

  const all = { environment: envInfo, runs: {} };

  for (const eng of ENGINES) {
    all.runs[eng.id] = {};
    for (const profile of PROFILES) {
      const reps = [];
      for (let rep = 1; rep <= REPS; rep++) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
        const consoleErrors = [], failedRequests = [];
        page.on("console", m => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 300)); });
        page.on("pageerror", e => consoleErrors.push("pageerror: " + String(e).slice(0, 300)));
        page.on("requestfailed", r => failedRequests.push(r.url()));
        page.on("response", r => { if (r.status() >= 400) failedRequests.push(r.status() + " " + r.url()); });

        // cold start: navigation -> engine ready
        const t0 = Date.now();
        await page.goto(BASE + eng.url, { waitUntil: "domcontentloaded" });
        let ready = false, readyErr = null;
        try {
          await page.waitForFunction("window.__bench && window.__bench.ready === true", null, { timeout: 30000 });
          ready = true;
        } catch (e) { readyErr = String(e).slice(0, 120); }
        const coldMs = Date.now() - t0;

        // warm start: cached reload
        const t1 = Date.now();
        await page.reload({ waitUntil: "domcontentloaded" });
        let warmMs = null;
        try {
          await page.waitForFunction("window.__bench && window.__bench.ready === true", null, { timeout: 30000 });
          warmMs = Date.now() - t1;
        } catch (e) { readyErr = readyErr || String(e).slice(0, 120); }

        // switch profile via UI button (keeps profile comparison user-reachable)
        const btnId = profile === "mobile" ? "#pMob" : "#pReal";
        try { await page.click(btnId, { timeout: 5000 }); } catch (e) { /* headless-only */ }

        // sampling window
        await page.waitForTimeout(SAMPLE_SECONDS * 1000);
        const metrics = await page.evaluate(() => {
          const b = window.__bench;
          return {
            engine: b.engine, profile: b.profile(),
            stats: b.stats(), loadMs: Math.round(b.loadMs),
            triangles: Math.round(b.triangles()), activeMeshes: b.activeMeshes(),
            drawCalls: b.drawCalls(),
            renderer: b.renderer,
            jsHeapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
          };
        });

        // screenshot at the shared initial camera
        const shot = path.join(SHOTS, `${eng.id}_${profile}.png`);
        await page.screenshot({ path: shot });

        const assets = await page.evaluate(async () => {
          const entries = performance.getEntriesByType("resource");
          const total = entries.reduce((s, e) => s + (e.transferSize || 0), 0);
          const js = entries.filter(e => e.name.endsWith(".js")).reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0);
          const glb = entries.filter(e => e.name.includes(".glb")).reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0);
          return { resourceEntries: entries.length, transferredBytes: total, jsBytes: js, glbBytes: glb };
        });

        await page.close();
        const runRec = { rep, coldMs, warmMs, ready, readyErr, metrics, assets, consoleErrors: consoleErrors.slice(0, 10), failedRequests };
        reps.push(runRec);
        fs.writeFileSync(path.join(RESULTS, "raw", `${eng.id}_${profile}_rep${rep}.json`), JSON.stringify(runRec, null, 2));
        console.log(`[${eng.id}/${profile} rep${rep}] cold=${coldMs}ms warm=${warmMs}ms fps=${metrics.stats.avg_fps?.toFixed(2)} dc=${metrics.drawCalls} tris=${metrics.triangles}`);
      }

      // summary for this engine/profile
      const ok = reps.filter(r => r.ready);
      all.runs[eng.id][profile] = {
        reps: reps.length, ready_reps: ok.length,
        cold_ms: { median: median(ok.map(r => r.coldMs)), all: ok.map(r => r.coldMs) },
        warm_ms: { median: median(ok.map(r => r.warmMs)), all: ok.map(r => r.warmMs) },
        avg_fps: { median: median(ok.map(r => r.metrics.stats.avg_fps)), all: ok.map(r => r.metrics.stats.avg_fps) },
        median_frame_ms: { median: median(ok.map(r => r.metrics.stats.median_ms)) },
        p95_frame_ms: { median: median(ok.map(r => r.metrics.stats.p95_ms)) },
        long_frames_gt50ms: { median: median(ok.map(r => r.metrics.stats.long_frames_gt50ms)) },
        draw_calls: { median: median(ok.map(r => r.metrics.drawCalls)) },
        triangles: { median: median(ok.map(r => r.metrics.triangles)) },
        active_meshes: { median: median(ok.map(r => r.metrics.activeMeshes)) },
        js_heap_mb: { median: median(ok.filter(r => r.metrics.jsHeapMB).map(r => r.metrics.jsHeapMB)) },
        transferred_bytes: { median: median(ok.map(r => r.assets.transferredBytes)) },
        js_bytes: { median: median(ok.map(r => r.assets.jsBytes)) },
        glb_bytes: { median: median(ok.map(r => r.assets.glbBytes)) },
        console_errors: reps.flatMap(r => r.consoleErrors).slice(0, 10),
        failed_requests: reps.flatMap(r => r.failedRequests).slice(0, 10),
      };
    }
  }

  all.software_renderer_warning =
    "All measurements come from headless Chromium on SwiftShader (software rasterizer). " +
    "They are real measurements of THIS environment, not of any physical device. " +
    "Redmi A1 (or any handheld): NOT TESTED.";
  fs.writeFileSync(path.join(RESULTS, "benchmark_summary.json"), JSON.stringify(all, null, 2));
  await browser.close();
  console.log("WROTE benchmark_summary.json");
}

main().catch(e => { console.error("HARNESS FAILURE:", e); process.exit(1); });
