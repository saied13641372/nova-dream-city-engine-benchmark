import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const stat = file => fs.statSync(path.join(root, file)).size;
function filesUnder(directory) {
  return fs.readdirSync(path.join(root, directory), { withFileTypes: true }).flatMap(entry => {
    const relative = path.posix.join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(relative) : [relative];
  });
}

const webFiles = filesUnder("game").filter(file => /\.(html|css|js)$/.test(file));
const applicationBytes = webFiles.reduce((sum, file) => sum + stat(file), 0) + stat("service-worker.js");
const shared = ["shared-assets/scene.json", "shared-assets/models/dream-city.glb"];
const selectedEngineFiles = {
  babylon: ["engines/babylon/vendor/babylon.js", "engines/babylon/vendor/babylonjs.loaders.min.js"],
  playcanvas: ["engines/playcanvas/vendor/playcanvas.min.js"],
};
const engineBytes = Object.fromEntries(Object.entries(selectedEngineFiles).map(([engine, files]) => [
  engine,
  Object.fromEntries(files.map(file => [file, stat(file)])),
]));
const sharedBytes = shared.reduce((sum, file) => sum + stat(file), 0);
const report = {
  generatedAt: new Date().toISOString(),
  status: "LOCAL_RAW_FILE_SIZES; NOT_BROWSER_TRANSFER_OR_DEVICE_BENCHMARK",
  sourceFileCount: webFiles.length,
  webSourceBytes: applicationBytes,
  sharedSceneAndGlbBytes: sharedBytes,
  candidateRuntimeBytes: engineBytes,
  estimatedFirstPlayRawBytes: Object.fromEntries(Object.entries(engineBytes).map(([engine, files]) => [
    engine,
    applicationBytes + sharedBytes + Object.values(files).reduce((sum, bytes) => sum + bytes, 0),
  ])),
  files: Object.fromEntries([...webFiles, "service-worker.js", ...shared, ...Object.values(selectedEngineFiles).flat()].map(file => [file, stat(file)])),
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
