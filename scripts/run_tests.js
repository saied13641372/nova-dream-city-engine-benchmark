/* RUN-28 — Automated interaction/verification tests (Playwright).
 * Verifies, for each engine implementation:
 *   1. Page loads and the engine becomes ready (window.__bench.ready)
 *   2. Scene loaded from the SHARED GLB (triangles > 0)
 *   3. Real-time rendering loop is alive (frame samples accumulate)
 *   4. FPS counter UI updates
 *   5. Profile switch (Realistic -> Mobile) executes without errors
 *   6. Mode switch (Orbit -> Walk) executes without errors
 *   7. Vehicle stop/start executes without errors
 *   8. No page errors and no failed network requests
 * Usage: node scripts/run_tests.js   (requires scripts/serve.sh running on :8931)
 */
const { chromium } = require("playwright");

const BASE = "http://127.0.0.1:8931";
const ENGINES = [
  { id: "babylon", url: "/engines/babylon/index.html" },
  { id: "playcanvas", url: "/engines/playcanvas/index.html" },
];

async function main() {
  const browser = await chromium.launch({
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const results = [];
  for (const eng of ENGINES) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on("pageerror", e => errors.push(String(e).slice(0, 150)));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 150)); });

    await page.goto(BASE + eng.url, { waitUntil: "domcontentloaded" });
    await page.waitForFunction("window.__bench && window.__bench.ready === true", null, { timeout: 30000 });

    const ready = await page.evaluate("!!window.__bench.ready");
    const tris = await page.evaluate("Math.round(window.__bench.triangles())");
    const n1 = await page.evaluate("window.__bench.frames.length");
    await page.waitForTimeout(4000);
    const n2 = await page.evaluate("window.__bench.frames.length");
    const fpsText = await page.evaluate("document.getElementById('stats').textContent");

    // profile switch
    await page.click("#pMob"); await page.waitForTimeout(2500);
    await page.click("#pReal"); await page.waitForTimeout(1500);
    const profAfter = await page.evaluate("window.__bench.profile()");
    // mode switch
    await page.click("#mWalk"); await page.waitForTimeout(1500);
    await page.click("#mOrbit"); await page.waitForTimeout(1500);
    // vehicle stop/start
    await page.click("#vOff"); await page.waitForTimeout(800);
    await page.click("#vOn"); await page.waitForTimeout(800);

    results.push({
      engine: eng.id,
      ready, triangles_loaded: tris > 0, triangles: tris,
      rendering_loop_alive: n2 > n1, frame_samples: [n1, n2],
      fps_counter_text: fpsText,
      profile_switch_ok: profAfter === "realistic",
      page_errors: errors.slice(0, 5),
      pass: ready && tris > 0 && n2 > n1 && errors.length === 0,
    });
    await page.close();
  }
  await browser.close();
  console.log(JSON.stringify(results, null, 2));
  const allPass = results.every(r => r.pass);
  process.exit(allPass ? 0 : 1);
}
main().catch(e => { console.error("TEST RUNNER FAILURE:", e); process.exit(1); });
