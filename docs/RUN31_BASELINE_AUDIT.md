# RUN-31 BASELINE AUDIT — Instruction 1

**Date:** 2026-12-31
**Repository:** `saied13641372/nova-dream-city-engine-benchmark` (the only repository touched)
**Auditor:** Z.ai, RUN-31, per `NOVA_DREAM_CITY_ZAI_EXECUTION_PLAN_RUN31_2026-12-31.md` Instruction 1.
**Purpose:** establish the truthful pre-RUN-31 state before any new work.

> Session note: the Z.ai sandbox was recycled mid-run; uncommitted working files were lost and
> this clone was re-synced from origin (fast-forward only). The audit below was performed by
> re-running the same verification commands against the repository and the GitHub API after the
> recycle, so every claim is still backed by a live command/API response from this RUN-31.

---

## 1. Repository / branch / HEAD evidence

| Item | Value | Evidence method |
|---|---|---|
| Local clone path | `/home/z/my-project/nova-dream-city-engine-benchmark` | filesystem |
| Branch | `main` (only branch) | `git branch -a` |
| Remote URL | `https://github.com/saied13641372/nova-dream-city-engine-benchmark.git` | `git remote -v` (origin was **missing** in the local clone at audit start; configured during this audit) |
| Local HEAD before sync | `58ac290` — RUN-28 commit | `git log --oneline` |
| Remote HEAD (GitHub API, before sync) | `2b8fc6e` | `GET /repos/.../commits?sha=main` |
| Local HEAD after fast-forward | `2b8fc6e` | `git merge --ff-only origin/main` |
| Remote visibility / default branch | public, `main` | GitHub API `/repos/...` |
| Token write permission on this repo | `push=true, pull=true, admin=true, maintain=true` | GitHub API `/repos/...` `permissions` object |

### 1.1 Required RUN-30 commit verification (Instruction 1 step 2)

| Commit | Present in remote? | Present locally (after fast-forward)? | Message |
|---|---|---|---|
| `f1f66b8` | YES (API commit list, dated 2026-12-31T02:54:02Z) | YES | "RUN-30: adaptive graphics spec (Low/Balanced/High, streaming, Redmi A1 targets) + access audit docs" |
| `2b8fc6e` | YES (remote `main` HEAD, dated 2026-12-31T02:54:59Z) | YES | "RUN-30: record verified push results (local==remote HEAD f1f66b8)" |
| `58ac290` | YES (ancestor) | YES | RUN-28 benchmark commit |

**Conclusion:** RUN-30's push claims in `RUN30_REPORT_2026-12-31_...md` §8 are **true and verified** —
the remote really does contain both RUN-30 commits and its HEAD was `2b8fc6e` before RUN-31 touched anything.
The sync performed here was a **fast-forward only** (`git merge --ff-only`); no history rewrite, no force-push,
no commit discarded.

### 1.2 Working-tree state at audit start

- After re-sync the clone matched origin exactly. In the pre-recycle audit, `git status --porcelain`
  showed 70 "modified" files that were **file-mode changes only** (`100644 → 100755`, sandbox mount
  artifact; `git diff --stat` = `0 insertions, 0 deletions`). Handled with `git config core.fileMode false`.
  Content was never lost or altered.

### 1.3 Credentials note (no secrets disclosed)

- The stored GitHub credential is used **only** through a credential-helper script that never echoes the token;
  no token appears in this report, in any tracked file, or in `.git/config`.
- The audit confirms the RUN-30 finding: the token is valid and has full write access to this exact repository.
  The historical HTTP 403 was a broken push path (missing remote + empty-password credential entry), **not**
  a missing GitHub permission. No user-side GitHub settings change is required.

---

## 2. Files inspected (Instruction 1 step 3)

| File / area | Inspected? | Notes |
|---|---|---|
| `docs/ADAPTIVE_GRAPHICS_SPEC.md` (RUN-30) | YES | Planning document only; explicitly states nothing is implemented (its §5) |
| `ENGINE_COMPARISON_REPORT.md` (+ RUN-30 addendum) | YES | NO FINAL WINNER declared; headless SwiftShader evidence labeled |
| `docs/PHASE1_TECHNICAL_RESEARCH.md` … `PHASE7_VISUAL_COMPARISON.md` | YES (titles + key sections) | Run-28 phase docs preserved |
| `docs/PHASE3_WONDERLAND_LIMITATION.md` | YES | Wonderland blocked by mandatory desktop editor; unchanged |
| `docs/PHASE4_GRAPHICS_PROFILES.md` | YES | REALISTIC / MOBILE profiles implemented as UI buttons (RUN-28) |
| `docs/PHASE5_BENCHMARK_RESULTS.md` | YES | 12 runs (2 engines × 2 profiles × 3 reps), headless SwiftShader |
| `scripts/run_benchmark.js`, `scripts/run_tests.js`, `scripts/build_assets.py`, `scripts/serve.sh` | YES | Reproducible harness present |
| `engines/babylon/{index.html,main.js}`, `engines/playcanvas/{index.html,main.js}` | YES (full read) | Both implement shared scene, orbit/walk cameras, pick-select, vehicle animation, `window.__bench` instrumentation |
| `engines/wonderland/*` | YES | Importable project files only (`nova-benchmark.wlp.json`, `js/city-vehicle.js`, README) — no runnable page |
| `shared-assets/models/dream-city.glb` | YES (parsed GLB JSON chunk) | 912,772 B; 55 unique meshes; node list verified (see §4) |
| `shared-assets/scene.json`, `asset_manifest.json`, textures, `ASSET_LICENSES.md` | YES | All original/procedural; licenses documented |
| `benchmark/results/*` (summary + 12 raw JSONs) and `benchmark/screenshots/*` (5 PNGs) | YES | Present and consistent with PHASE5 tables |
| `README.md`, `CHANGELOG.md`, `LICENSE` | YES | RUN-30 entries appended, history intact |

## 3. Comparison against Master Specification v1.7 — §52 and §53

### 3.1 §52 (RUN-29 four-state record) — current truth after RUN-30

| §52 item | Status at RUN-31 start |
|---|---|
| Wonderland Editor/CLI deep check & access limitation | Documented; still blocked (`PHASE3_WONDERLAND_LIMITATION.md`) |
| Wonderland login/license error recorded | Done (documented) |
| Re-run automated Babylon/PlayCanvas tests | Done in RUN-28/29; evidence in `benchmark/results/` |
| 12 benchmark scenarios recorded | Done (headless class only) |
| Comparison + limitations docs updated | Done |
| **Push RUN-29/30 changes to GitHub** | **Was blocked (HTTP 403) at §52 writing time; RESOLVED in RUN-30** — real push verified (§1.1 above) |
| Physical Redmi A1 test | **NOT TESTED** — still true |
| Final engine selection | **Not made** — still true; no winner declared |

### 3.2 §53 (new adaptive-realism requirements) — truthful classification

Classification vocabulary: **documented** (written spec only) / **implemented** (code exists in a benchmark
prototype) / **tested** (measured, automated/headless evidence) / **physically verified** (real device evidence) /
**blocked**.

| §53 requirement | RUN-31 baseline classification |
|---|---|
| 53.1 visual goal (near-realistic, family-friendly, engineered optimization) | documented (RUN-30 spec + RUN-28 report); no production asset work yet |
| 53.2 three profiles Low / Balanced / High | **documented only at audit start** — `ADAPTIVE_GRAPHICS_SPEC.md` §2 defines them; prototypes had only RUN-28's two profiles (REALISTIC / MOBILE). RUN-31 adds prototype profiles (see RUN-31 report) |
| 53.2 controlled quality reduction without oscillation | documented only at audit start; RUN-31 adds prototype hysteresis implementation |
| 53.2 temperature detection only via valid API; else frame-time signals | documented only; no device temperature API is read or claimed anywhere |
| 53.3 LOD/HLOD | documented only at audit start; RUN-31 adds prototype LOD (distance proxies) — not HLOD, not production LOD |
| 53.3 instancing/batching | documented only (GLB has 55 unique meshes; no instancing in prototypes) |
| 53.3 texture compression + mipmaps + texture budget | documented only (GLB embeds PNG textures; no KTX2/BasisU pipeline) |
| 53.3 frustum culling (+ occlusion where beneficial) | engine defaults exist implicitly; RUN-31 measures exposed counters only; occlusion culling not implemented |
| 53.3 region-based loading + disposal | documented only — not implemented in RUN-31 (single-GLB scene) |
| 53.3 real measurement of draw calls/triangles/texture size/load time/frame time/memory | **tested** (headless) for draw calls, triangles, frame time, JS heap, load time — via `__bench`; texture memory and input latency partially measured (page-internal latency only; texture memory unavailable) |
| 53.4 neighborhoods with budgets | documented only |
| 53.5 Redmi A1 as minimum reference device | documented (spec); **NOT TESTED — no physical-device evidence exists** |
| 53.5 Low-profile 30 FPS target in controlled scene | **target only — never achieved, never measured on any device** |
| 53.5 measure time-to-interactive, frame drops, memory, network, touch responsiveness | partially tested (headless): load time, frame time, heap; true device touch latency NOT measured |
| 53.6 city stays independent; no integration into Korosh Nova / teacher web app | respected; nothing merged |
| 53.7 no APK/AAB / Expo EAS without explicit approval | respected; none built |

### 3.3 Mismatches found between reports and repository contents

1. `RUN30_REPORT...md` §1 says tokens are stored in `/home/z/my-project/.secrets/` — the sandbox actually
   holds a combined credential file (`.gh_creds`) **and** `.secrets/`. Immaterial to the repository, noted for accuracy.
2. No report/repo mismatch was found in the core claims: every file referenced by the RUN-28/30 reports exists,
   and the measured numbers in `PHASE5` / `ENGINE_COMPARISON_REPORT` match `benchmark/results/*`.
3. The v1.7 checklist file itself (§52 table) still marks the RUN-29 push as blocked — that row is now stale
   relative to the verified RUN-30 push; it is intentionally left untouched in the checklist (the user's own file)
   and corrected here instead.

## 4. Shared GLB node inventory (evidence for Instruction 2 scene coverage)

Parsed from the GLB JSON chunk:

- Terrain & streets: `terrain`, `road`, `path_1`, `path_2`, `path_3` (sidewalks present)
- Buildings: 3 × (`_walls`, `_roof`, `_door`) with facade/roof textures → readable architectural detail
- Vegetation: 14 × (`tree_trunk_N` + `tree_foliage_N`), 8 × `bush_N`
- Vehicle: `vehicle_body` + 4 × `vehicle_wheel_N`
- Textures: 11 embedded images (grass, road, dirt, facade, roof, bark, foliage, paint…)

**Scene-requirement coverage for Instruction 2:** terrain variation ✓, road ✓, sidewalk ✓, detailed building ✓,
trees/vegetation ✓, sky/lighting/shadow ✓ (engine-side), touch camera + selection ✓ (RUN-28 code),
**controllable vehicle — was NOT present** (RUN-28 vehicle was AI-driven only) → RUN-31 adds a drive mode
(movable-vehicle placeholder with equivalent interaction), documented identically in both engines.

## 5. Blockers entering RUN-31

1. Wonderland Engine: still cannot run (desktop editor mandatory, no headless path). Unchanged, not bypassed.
2. Physical Redmi A1: no device in this sandbox. All physical-device rows remain NOT TESTED.
3. Texture-memory metric: no supported browser API in the current harness; marked unavailable rather than estimated.

## 6. RUN-31 status section (appended — no prior history rewritten)

- RUN-28/29/30 commits, reports and measured data preserved exactly as they were.
- Local clone fast-forwarded `58ac290 → 2b8fc6e` to match the verified remote HEAD before any new work.
- This audit document is the first RUN-31 artifact.

*Every claim above traces to a command output or API response produced during this audit; nothing was
assumed from earlier reports without re-verification.*
