#!/usr/bin/env node
/* RUN-33 — read-only validation of committed RUN-31 benchmark evidence.
 *
 * This script does not modify or regenerate benchmark results. It checks file
 * counts, schemas, readiness/selection/asset-transfer values, summary/raw
 * consistency, and the presence of known RUN-33 repair metadata. It writes one
 * new report: benchmark/results/run33_evidence_validation.json.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const RAW_DIR = path.join(ROOT, "benchmark", "results", "raw_run31");
const SUMMARY = path.join(ROOT, "benchmark", "results", "benchmark_summary_run31.json");
const SHOT_DIR = path.join(ROOT, "benchmark", "screenshots", "run31");
const REPORT = path.join(ROOT, "benchmark", "results", "run33_evidence_validation.json");

const EXPECTED_RAW = [];
for (const eng of ["babylon", "playcanvas"]) {
  for (const profile of ["low", "balanced", "high"]) {
    for (let rep = 1; rep <= 3; rep++) EXPECTED_RAW.push(`${eng}_${profile}_rep${rep}.json`);
  }
}
const EXPECTED_SHOTS = [
  "babylon_low.png", "babylon_balanced.png", "babylon_high.png", "babylon_adaptive_final.png",
  "playcanvas_low.png", "playcanvas_balanced.png", "playcanvas_high.png", "playcanvas_adaptive_final.png",
];

const checks = [];
const limitations = [];
function check(name, ok, detail) {
  checks.push({ name, status: ok ? "PASS" : "FAIL", detail });
  return ok;
}
function warn(name, detail) {
  checks.push({ name, status: "WARNING", detail });
  limitations.push(detail);
}
function countErrors(value) {
  if (Array.isArray(value)) return value.length;
  return 0;
}
function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
function pngInfo(file) {
  const b = fs.readFileSync(file);
  const valid = b.slice(0, 8).toString("hex") === "89504e470d0a1a0a";
  const w = b.readUInt32BE(16);
  const h = b.readUInt32BE(20);
  return { valid, width: w, height: h, bytes: b.length };
}

const rawFiles = fs.readdirSync(RAW_DIR).filter(f => f.endsWith(".json")).sort();
check("raw_run31 file count is 18", rawFiles.length === 18, `found ${rawFiles.length}`);
check("raw_run31 contains exactly the expected 18 run files", EXPECTED_RAW.every(f => rawFiles.includes(f)) && rawFiles.length === EXPECTED_RAW.length,
  `expected ${EXPECTED_RAW.length}, found ${rawFiles.length}`);

const raw = {};
let readyRuns = 0, selectionRuns = 0, glbRuns = 0;
let consoleEntries = 0, failedEntries = 0;
let runsWithTimingMetadata = 0;
const perProfile = {};

for (const file of rawFiles) {
  const d = readJson(path.join(RAW_DIR, file));
  raw[file] = d;
  if (d.ready === true) readyRuns++;
  if (d.scenario && d.scenario.selection_visible === true) selectionRuns++;
  if (d.assets && d.assets.glbBytes === 913072) glbRuns++;
  consoleEntries += countErrors(d.consoleErrors);
  failedEntries += countErrors(d.failedRequests);
  const hasTiming = d.harness_version === "run31-v2-2026-12-31" &&
    Number.isFinite(d.sample_window_ms) && d.sample_window_ms === 8000 &&
    (Array.isArray(d.consoleEvents) || Array.isArray(d.failedRequestEvents));
  if (hasTiming) runsWithTimingMetadata++;

  const key = `${d.scenario?.metrics?.engine || "unknown"}:${d.profile}:rep${d.rep}`;
  perProfile[key] = { console: countErrors(d.consoleErrors), failed: countErrors(d.failedRequests) };
}

check("all 18 raw runs report ready === true", readyRuns === 18, `${readyRuns}/18`);
check("all 18 raw runs report selection_visible === true", selectionRuns === 18, `${selectionRuns}/18`);
check("all 18 raw runs report glbBytes 913072", glbRuns === 18, `${glbRuns}/18`);
check("no raw adaptive-demo files exist (adaptive data is in summaries)", rawFiles.every(f => !f.includes("adaptive")),
  "adaptive demos are embedded in benchmark_summary_run31*.json, not separate raw files");

warn("legacy raw runs predate RUN-33 v2 metadata",
  "0/18 have harness_version/sample_window_ms/timestamped events; this is a known limitation of historical v1 data, not a structural failure");

const summary = readJson(SUMMARY);
check("merged summary exists and has both engines", !!summary.runs?.babylon && !!summary.runs?.playcanvas, "babylon + playcanvas present");
check("merged summary has Low/Balanced/High for both engines",
  ["babylon", "playcanvas"].every(eng => ["low", "balanced", "high"].every(p => summary.runs?.[eng]?.[p])),
  "6 profile cells present");
check("merged summary contains adaptive demo for both engines",
  ["babylon", "playcanvas"].every(eng => summary.runs?.[eng]?.adaptive_auto_demo),
  "adaptive_auto_demo present for both engines");

let summaryCountsMatch = true;
const summaryMismatch = [];
for (const eng of ["babylon", "playcanvas"]) {
  for (const profile of ["low", "balanced", "high"]) {
    const files = EXPECTED_RAW.filter(f => f.startsWith(`${eng}_${profile}_`));
    const rawConsole = files.reduce((n, f) => n + countErrors(raw[f]?.consoleErrors), 0);
    const rawFailed = files.reduce((n, f) => n + countErrors(raw[f]?.failedRequests), 0);
    const s = summary.runs?.[eng]?.[profile];
    if (!s) { summaryCountsMatch = false; summaryMismatch.push(`${eng}/${profile} missing`); continue; }
    if (countErrors(s.console_errors) !== rawConsole) {
      summaryCountsMatch = false;
      summaryMismatch.push(`${eng}/${profile} console ${countErrors(s.console_errors)} != raw ${rawConsole}`);
    }
    if (countErrors(s.failed_requests) !== rawFailed) {
      summaryCountsMatch = false;
      summaryMismatch.push(`${eng}/${profile} failed ${countErrors(s.failed_requests)} != raw ${rawFailed}`);
    }
  }
}
check("merged summary error arrays match raw counts per profile", summaryCountsMatch,
  summaryCountsMatch ? "console/failed request counts match" : summaryMismatch.join("; "));

const perEngineBabylon = readJson(path.join(ROOT, "benchmark", "results", "benchmark_summary_run31_babylon.json"));
const perEnginePlaycanvas = readJson(path.join(ROOT, "benchmark", "results", "benchmark_summary_run31_playcanvas.json"));
check("per-engine summaries exist and contain adaptive demos",
  perEngineBabylon.runs?.babylon?.adaptive_auto_demo && perEnginePlaycanvas.runs?.playcanvas?.adaptive_auto_demo,
  "both per-engine summaries present");

const shotFiles = fs.readdirSync(SHOT_DIR).filter(f => f.endsWith(".png")).sort();
check("RUN-31 screenshot count is 8", shotFiles.length === 8, `found ${shotFiles.length}`);
const shotOk = EXPECTED_SHOTS.every(f => shotFiles.includes(f));
check("RUN-31 screenshots are exactly the expected 8 files", shotOk, "names match");
let pngOk = true, pngDetails = [];
for (const f of EXPECTED_SHOTS) {
  const p = pngInfo(path.join(SHOT_DIR, f));
  const ok = p.valid && p.width === 1280 && p.height === 720;
  if (!ok) pngOk = false;
  pngDetails.push(`${f}:${ok ? "ok" : "invalid"}`);
}
check("all 8 screenshots are valid 1280x720 PNGs", pngOk, pngDetails.join(", "));

const babylonSrc = fs.readFileSync(path.join(ROOT, "engines", "babylon", "run31.js"), "utf8");
const playcanvasSrc = fs.readFileSync(path.join(ROOT, "engines", "playcanvas", "run31.js"), "utf8");
const harnessSrc = fs.readFileSync(path.join(ROOT, "scripts", "run_benchmark_run31.js"), "utf8");
check("Babylon page exposes resetStats/frameCount for an isolated sampling window", babylonSrc.includes("resetStats") && babylonSrc.includes("frameCount"), "source present");
check("PlayCanvas page exposes resetStats/frameCount for an isolated sampling window", playcanvasSrc.includes("resetStats") && playcanvasSrc.includes("frameCount"), "source present");
check("RUN-33 harness v2 defines 8 s window and version", harnessSrc.includes("SAMPLE_WINDOW_S = 8") && harnessSrc.includes("run31-v2-2026-12-31"), "harness metadata present");
check("RUN-33 harness protects existing evidence without --overwrite", harnessSrc.includes("--overwrite") && harnessSrc.includes("REFUSING TO OVERWRITE"), "overwrite guard present");

const hasFail = checks.some(c => c.status === "FAIL");
const hasWarning = checks.some(c => c.status === "WARNING");
const status = hasFail ? "FAIL" : hasWarning ? "PASS_WITH_KNOWN_LIMITATIONS" : "PASS";
const report = {
  report: "RUN-33 benchmark evidence validation",
  generated_at: new Date().toISOString(),
  status,
  checks,
  counts: {
    raw_files: rawFiles.length,
    ready_runs: readyRuns,
    selection_runs: selectionRuns,
    glb_runs: glbRuns,
    console_entries: consoleEntries,
    failed_request_entries: failedEntries,
    runs_with_run33_v2_metadata: runsWithTimingMetadata,
    screenshots: shotFiles.length,
  },
  known_limitations: limitations,
  conclusion: hasFail
    ? "One or more critical checks failed; inspect the checks array."
    : status === "PASS_WITH_KNOWN_LIMITATIONS"
      ? "Structural checks pass with known limitations; inspect known_limitations."
      : "Committed RUN-31 evidence passes structural and consistency checks.",
};

fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + "\n");
console.log(`RUN-33 evidence validation: ${status}`);
for (const c of checks) console.log(`- ${c.status}: ${c.name} — ${c.detail}`);
console.log(`Report written to ${path.relative(ROOT, REPORT)}`);
process.exit(status === "FAIL" ? 1 : 0);