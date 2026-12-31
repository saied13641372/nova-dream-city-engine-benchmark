#!/usr/bin/env node
/* Dependency-free static server for phone-accessible benchmark testing.
 *
 * Usage:
 *   node scripts/serve_static.js [port] [--host 127.0.0.1] [--root <dir>]
 *
 * Defaults:
 *   port 8000
 *   host 127.0.0.1 (phone-local / localhost)
 *   root  repository root
 *
 * For LAN or a cloud preview proxy that connects to the container interface:
 *   node scripts/serve_static.js 8000 --host 0.0.0.0
 *
 * Stop with Ctrl+C. No Python, Playwright, or third-party dependencies.
 */
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".wasm": "application/wasm",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".pdf": "application/pdf",
};

const FORBIDDEN_SEGMENTS = new Set(["node_modules"]);

function isForbiddenRelative(rel) {
  if (rel === "" || rel === ".") return false;
  return path.normalize(rel).split(path.sep).some((seg) => seg.startsWith(".") || FORBIDDEN_SEGMENTS.has(seg));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function urlForRelative(rel) {
  return "/" + rel.split(path.sep).map(encodeURIComponent).join("/");
}

function sendHtml(req, res, status, html) {
  res.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  if (req.method === "HEAD") res.end();
  else res.end(html);
}

function sendText(req, res, status, text) {
  sendHtml(req, res, status, `<!doctype html><meta charset="utf-8"><title>${status}</title><p>${escapeHtml(text)}</p>`);
}

function serveFile(req, res, filePath, stat) {
  const type = MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream";
  res.writeHead(200, {
    "Content-Type": type,
    "Content-Length": stat.size,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  const stream = fs.createReadStream(filePath);
  stream.on("error", () => res.destroy());
  stream.pipe(res);
}

function listDirectory(req, res, dir, rootReal) {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !isForbiddenRelative(path.relative(rootReal, path.join(dir, entry.name))))
    .sort((a, b) => a.name.localeCompare(b.name));

  const rows = entries.map((entry) => {
    const childRel = path.relative(rootReal, path.join(dir, entry.name));
    const href = urlForRelative(childRel) + (entry.isDirectory() ? "/" : "");
    const label = escapeHtml(entry.name + (entry.isDirectory() ? "/" : ""));
    const size = entry.isDirectory() ? "" : ` — ${entry.size} bytes`;
    return `<li><a href="${escapeHtml(href)}">${label}</a>${size}</li>`;
  }).join("");

  const parent = path.dirname(dir);
  const parentLink = parent === rootReal ? "" : `<li><a href="${escapeHtml(urlForRelative(path.relative(rootReal, parent)))}/">../</a></li>`;
  const title = escapeHtml(path.relative(rootReal, dir) || "/");

  const html = `<!doctype html>
<meta charset="utf-8">
<title>Static index — ${title}</title>
<h1>Static index — ${title}</h1>
<ul>${parentLink}${rows}</ul>
<p>Dependency-free benchmark static server.</p>`;
  sendHtml(req, res, 200, html);
}

function createStaticServer(root) {
  const rootReal = fs.realpathSync(root);

  return http.createServer((req, res) => {
    const started = Date.now();
    res.on("finish", () => {
      console.log(`${req.method} ${req.url} ${res.statusCode} ${Date.now() - started}ms`);
    });

    if (req.method !== "GET" && req.method !== "HEAD") {
      sendText(req, res, 405, "Method not allowed. Use GET or HEAD.");
      return;
    }

    let url;
    try {
      url = new URL(req.url, "http://localhost");
    } catch {
      sendText(req, res, 400, "Bad request URL.");
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      sendText(req, res, 400, "Malformed URL encoding.");
      return;
    }
    if (pathname.includes("\0")) {
      sendText(req, res, 400, "Bad request.");
      return;
    }

    const relativeFromUrl = pathname.replace(/^\/+/, "");
    const candidate = path.resolve(rootReal, `.${pathname.startsWith("/") ? pathname : `/${pathname}`}`);
    let real;
    try {
      real = fs.realpathSync(candidate);
    } catch {
      sendText(req, res, 404, "Not found.");
      return;
    }

    if (real !== rootReal && !real.startsWith(rootReal + path.sep)) {
      sendText(req, res, 403, "Forbidden.");
      return;
    }

    const realRelative = path.relative(rootReal, real);
    if (realRelative.startsWith("..") || path.isAbsolute(realRelative)) {
      sendText(req, res, 403, "Forbidden.");
      return;
    }
    if (isForbiddenRelative(realRelative)) {
      sendText(req, res, 403, "Forbidden.");
      return;
    }

    let stat;
    try {
      stat = fs.statSync(real);
    } catch {
      sendText(req, res, 404, "Not found.");
      return;
    }

    if (stat.isDirectory()) {
      const index = path.join(real, "index.html");
      if (fs.existsSync(index) && fs.statSync(index).isFile()) {
        serveFile(req, res, index, fs.statSync(index));
        return;
      }
      listDirectory(req, res, real, rootReal);
      return;
    }

    if (!stat.isFile()) {
      sendText(req, res, 404, "Not found.");
      return;
    }
    serveFile(req, res, real, stat);
  });
}

function printUrls(port, host, root) {
  const displayHost = host === "::" ? "[::1]" : host;
  const babylon = `http://${displayHost}:${port}/engines/babylon/run31.html`;
  const playcanvas = `http://${displayHost}:${port}/engines/playcanvas/run31.html`;
  console.log(`Serving ${fs.realpathSync(root)}`);
  console.log(`Babylon:   ${babylon}`);
  console.log(`PlayCanvas:${playcanvas}`);
  if (host === "0.0.0.0" || host === "::") {
    for (const entries of Object.values(os.networkInterfaces())) {
      for (const entry of entries || []) {
        if (entry.family === "IPv4" && !entry.internal) {
          console.log(`LAN:       http://${entry.address}:${port}/engines/babylon/run31.html`);
          console.log(`LAN:       http://${entry.address}:${port}/engines/playcanvas/run31.html`);
        }
      }
    }
  }
  console.log("Stop: Ctrl+C");
}

function start() {
  const args = process.argv.slice(2);
  let port = 8000;
  let host = "127.0.0.1";
  let root = path.resolve(__dirname, "..");

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--host") {
      host = args[++i];
      if (!host) {
        console.error("--host requires a value.");
        process.exit(1);
      }
    } else if (arg === "--root") {
      root = path.resolve(args[++i] || ".");
    } else if (arg === "--help" || arg === "-h") {
      console.log("Usage: node scripts/serve_static.js [port] [--host 127.0.0.1] [--root <dir>]");
      process.exit(0);
    } else if (/^\d+$/.test(arg)) {
      port = Number(arg);
    } else {
      console.error(`Unknown argument: ${arg}`);
      process.exit(1);
    }
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error("Port must be an integer from 1 to 65535.");
    process.exit(1);
  }
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    console.error(`Root directory does not exist: ${root}`);
    process.exit(1);
  }

  const server = createStaticServer(root);
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use. Choose another port.`);
    } else {
      console.error(err.message);
    }
    process.exit(1);
  });

  server.listen(port, host, () => {
    const actual = server.address().port;
    printUrls(actual, host, root);
  });

  const shutdown = (signal) => {
    console.log(`\nStopping server (${signal}).`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 1000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

if (require.main === module) start();

module.exports = { createStaticServer, MIME, isForbiddenRelative };