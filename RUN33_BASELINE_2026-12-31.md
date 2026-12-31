# RUN-33 BASELINE RECORD — 2026-12-31

**Repository:** `saied13641372/nova-dream-city-engine-benchmark`
**Local path:** `/workspace/app`
**Active branch:** `kilo/playful-elm-u8o`
**Remote:** `https://github.com/saied13641372/nova-dream-city-engine-benchmark.git`

## Git state at baseline

| Item | Value |
|---|---|
| Local HEAD | `0278fa626622745cf1788e64ddce49d7aaf71351` |
| Remote `kilo/playful-elm-u8o` | `0278fa626622745cf1788e64ddce49d7aaf71351` |
| Remote `main` | `0278fa626622745cf1788e64ddce49d7aaf71351` |
| Local vs remote branch divergence | 0 local-only / 0 remote-only |
| `main` vs `kilo/playful-elm-u8o` | `0 0` |
| Working tree | Clean; no uncommitted or untracked changes |
| Last commit | `0278fa6` — RUN-31 checkpoint 3 (reports, test matrix, decision brief, delivery report, README/CHANGELOG) |
| Prior checkpoint | `defdbeb` — RUN-31 checkpoint 2 (measured results, screenshots, PlayCanvas selection fix) |
| Prior checkpoint | `aa91daf` — RUN-31 checkpoint 1 (scene spec v1.1.0, pages, harness, baseline/device docs) |

## Baseline evidence inventory

| Item | Count / value |
|---|---|
| `benchmark/results/raw_run31/*.json` | 18 files (2 engines × 3 profiles × 3 reps) |
| `benchmark/screenshots/run31/*.png` | 8 files (4 per engine: 3 profiles + adaptive final) |
| RUN-31 summary files | 3 (`benchmark_summary_run31.json`, `_babylon.json`, `_playcanvas.json`) |
| Legacy RUN-28 raw files | 12 |
| Shared GLB | 912,772 bytes; 56 nodes / 55 meshes; estimated 26,968 triangles |
| `scene.json` | v1.1.0 with Low/Balanced/High profiles and adaptive parameters |
| Wonderland files | `nova-benchmark.wlp.json`, `js/city-vehicle.js`, `README.md` only; no runtime/page |

## Tooling limitations at baseline

- Node.js `v24.24.0` is available; `node --check` passes for the RUN-31 engine and harness JavaScript.
- Playwright is **not installed** (`MODULE_NOT_FOUND`), so the benchmark harness cannot be rerun in this environment without installing tooling.
- `python3` is **not installed** (`command -v python3` exits 1), so the documented `python3 -m http.server` path cannot be executed here.
- This model/runtime cannot accept image input, so PNG visual content was not visually inspected; PNG signatures and dimensions were checked with Node.

## Baseline conclusion

The repository was clean and synchronized before RUN-33. No existing evidence was overwritten, deleted, or rewritten. All RUN-33 work will be additive or explicitly corrective, with prior benchmark data preserved.