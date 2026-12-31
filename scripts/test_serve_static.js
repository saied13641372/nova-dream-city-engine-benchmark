#!/usr/bin/env node
/* RUN-34 — smoke test for scripts/serve_static.js.
 * Starts the server on an ephemeral localhost port and checks the benchmark
 * pages, assets, MIME types, directory listing, HEAD, and traversal blocking.
 */
const path = require("path");
const http = require("http");
const { createStaticServer } = require("./serve_static");

const ROOT = path.resolve(__dirname, "..");
const server = createStaticServer(ROOT);

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
}
function pass(message) {
  console.log(`PASS: ${message}`);
}

async function request(p, options = {}) {
  return fetch(`http://127.0.0.1:${server.address().port}${p}`, options);
}

function rawRequest(p) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: "127.0.0.1", port: server.address().port, path: p }, (res) => {
      res.resume();
      res.on("end", () => resolve(res));
    });
    req.on("error", reject);
  });
}

async function checkFile(p, expectedStatus, expectedType, expectedLength) {
  const res = await request(p);
  if (res.status !== expectedStatus) {
    fail(`${p} status ${res.status} !== ${expectedStatus}`);
    return null;
  }
  const type = res.headers.get("content-type") || "";
  if (expectedType && !type.startsWith(expectedType)) {
    fail(`${p} content-type "${type}" does not start with ${expectedType}`);
  }
  if (expectedLength != null) {
    const len = Number(res.headers.get("content-length"));
    if (len !== expectedLength) fail(`${p} content-length ${len} !== ${expectedLength}`);
  }
  pass(`${p} -> ${res.status} ${type}${expectedLength != null ? ` (${expectedLength} bytes)` : ""}`);
  return res;
}

async function main() {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  try {
    const root = await request("/");
    if (root.status !== 200 || !(await root.text()).includes("engines")) fail("root directory listing missing engines entry");
    else pass("root directory listing works");

    await checkFile("/engines/babylon/run31.html", 200, "text/html");
    await checkFile("/engines/playcanvas/run31.html", 200, "text/html");
    await checkFile("/shared-assets/scene.json", 200, "application/json");
    await checkFile("/shared-assets/models/dream-city.glb", 200, "model/gltf-binary", 912772);
    await checkFile("/engines/babylon/vendor/babylon.js", 200, "text/javascript");
    await checkFile("/engines/playcanvas/vendor/playcanvas.min.js", 200, "text/javascript");
    await checkFile("/shared-assets/textures/grass.png", 200, "image/png");
    await checkFile("/engines/babylon", 200, "text/html");

    const scene = await (await request("/shared-assets/scene.json")).json();
    if (scene.meta?.version !== "1.1.0 (RUN-31)") fail("scene.json version is not 1.1.0 (RUN-31)");
    else pass("scene.json version is 1.1.0 (RUN-31)");

    const missing = await request("/definitely-not-a-real-asset");
    if (missing.status !== 404) fail(`missing asset returned ${missing.status}, expected 404`);
    else pass("missing asset returns 404");

    const dotfile = await request("/.git/config");
    if (dotfile.status !== 403) fail(`/.git/config returned ${dotfile.status}, expected 403`);
    else pass("dotfile/.git path is blocked with 403");

    const modules = await request("/node_modules/package.json");
    if (![403, 404].includes(modules.status)) {
      fail(`/node_modules/package.json returned ${modules.status}, expected 403/404`);
    } else {
      pass(`node_modules path is blocked/unavailable with ${modules.status}`);
    }

    for (const p of ["/..%2f..%2fetc%2fpasswd", "/%2e%2e/%2e%2e/etc/passwd"]) {
      const res = await rawRequest(p);
      if (res.statusCode < 400) fail(`traversal ${p} returned ${res.statusCode}, expected 403/404`);
      else pass(`traversal ${p} blocked with ${res.statusCode}`);
    }

    const head = await request("/engines/babylon/run31.html", { method: "HEAD" });
    if (head.status !== 200) fail(`HEAD page returned ${head.status}`);
    else if (head.headers.get("content-length") !== String(require("fs").statSync(path.join(ROOT, "engines/babylon/run31.html")).size)) {
      fail("HEAD page content-length mismatch");
    } else pass("HEAD request returns page headers with correct content-length");
  } catch (err) {
    fail(`unexpected error: ${err.message}`);
  } finally {
    server.close();
  }
}

main();