import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const files = [
  "game/index.html",
  "game/styles.css",
  "game/game.js",
  "shared-assets/models/dream-city.glb",
  "shared-assets/scene.json",
];

function size(file) {
  return fs.existsSync(path.join(root, file)) ? fs.statSync(path.join(root, file)).size : null;
}

const report = {
  generatedAt: new Date().toISOString(),
  status: "AUTOMATED_LOCAL_MEASUREMENTS_ONLY",
  initialGameFilesBytes: files.slice(0, 3).reduce((sum, file) => sum + (size(file) || 0), 0),
  files: Object.fromEntries(files.map(file => [file, size(file)])),
  startupTimeMs: null,
  fps: null,
  frameTime: null,
  memory: null,
  networkUsage: null,
  redmiA1: "NOT_TESTED",
  webglRendering: "NOT_TESTED",
  temperature: "NOT_TESTED",
  battery: "NOT_TESTED",
};

fs.writeFileSync(path.join(root, "docs/PART3_RELEASE_METRICS.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
