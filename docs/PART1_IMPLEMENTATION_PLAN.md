# NOVA DREAM CITY — Part 1 Implementation Plan and Part 2 Gate

**Scope:** planning only. This document does not authorize code or asset implementation.
**Part 1 state:** architecture, world design, and engine evidence dossier prepared for user
review. **Part 2 is not started.**

## 1. Part 1 baseline audit

| Area | Verified status | Reuse / gap |
|---|---|---|
| Babylon.js | RUN-28 and RUN-31 browser benchmark pages, vendored engine/loader, profiles, input, diagnostics, prototype LOD/auto mode | Reuse tests and rendering findings; no full-game module boundaries, world runtime, or production error/save handling |
| PlayCanvas | RUN-28 and RUN-31 code-first engine-only pages, vendored engine, profile/LOD/auto prototypes | Best current low-payload/draw-call signals; verify actual Android GPU behavior; no game systems |
| Wonderland Engine | `.wlp.json`, vehicle reference component, manual editor instructions; no runnable project output | Not tested and blocked by desktop editor in this environment; do not bypass |
| Shared assets | Procedural 140 m terrain, straight road, three building shells, paths, car, vegetation, generated textures, GLB, scene spec | Reuse original generator/material conventions; redesign for the 8×6 city and modular districts |
| Graphics | RUN-28 Realistic/Mobile; RUN-31 Low/Balanced/High, diagnostics, adaptive thresholds, vegetation proxy LOD | Prototype only; HLOD, instancing work, compressed texture pipeline, culling policy, streaming, memory unloading remain missing |
| Gameplay | Benchmark orbit/walk/selection/vehicle demo | No plot placement, building interactions, functional destination loops, quests, economy, achievements, NPC/pet behavior, save-state |
| Mobile | Persian RUN-35 Termux guide and test template; pages serve locally | Redmi A1 still NOT TESTED; physical touch, Android browser, long-session performance absent |
| Git/reports | `main` at `8189f58`, clean and equal to remote at audit; RUN-28/30/31 docs and RUN-35 package present | RUN33/RUN34 and standalone RUN35 reports are absent; no history was rewritten |

Detailed contracts are in [`MASTER_GAME_ARCHITECTURE.md`](./MASTER_GAME_ARCHITECTURE.md),
the map and gameplay plan in [`WORLD_DESIGN_MASTER.md`](./WORLD_DESIGN_MASTER.md), and
the three-engine evidence in [`ENGINE_FINAL_DECISION.md`](./ENGINE_FINAL_DECISION.md).

## 2. Part 2 may start only after approval

Required user response before engine-specific work:

1. Review the engine dossier and accept its limitations.
2. Explicitly name one engine for the vertical slice.
3. Explicitly authorize **Part 2**. An engine preference alone is not permission to build
   an APK, publish, or integrate with another repository.

If the user requests more evidence instead, remain in planning/testing preparation. The
first useful test is the RUN-35 phone procedure on Redmi A1; it tests both working web
engines without changing versions or conditions.

## 3. Proposed Part 2 sequence (not started)

| Stage | Proposed work after approval | Exit condition |
|---|---|---|
| P2.0 — approved-engine shell | Add only the selected engine adapter, app bootstrap, explicit loading/error states, responsive canvas, and local serving workflow. Keep RUN-28/31 pages untouched. | Selected engine starts and disposes reliably; WebGL2 capability and missing-asset failures are visible. |
| P2.1 — Founders District map | Create the 8×6 plot catalog and road/sidewalk grid with stable plot IDs. Use placeholder art only when clearly labeled. | All 48 plots render in their expected coordinates; crossings, entrances, and camera bounds work. |
| P2.2 — player and camera | Implement orbit/tap gesture arbitration, one-finger camera, pinch zoom, Walk controls, selection feedback, and context actions. | A repeatable touch test shows no selection on camera drags, no UI pointer leakage, and clear action/cancel feedback. |
| P2.3 — meaningful vertical loop | Implement the central square map/task board, student home, one functional destination activity, an earned reward, and achievement feedback. | One task can be accepted, completed, rewarded, inspected, and exited; no visible control is a no-op. |
| P2.4 — local persistence | Add versioned IndexedDB snapshot, migration boundary, autosave/checkpoint, load/resume, and corrupt/full-storage recovery UX. | A browser restart preserves validated progress, and error paths never report a false save success. |
| P2.5 — performance and art baseline | Add profile controls and measured counters, reduce overdraw/material duplication, create representative modular assets, and test the selected device. | Redmi A1 run records real rendering, FPS/frame percentiles, load time, heat/battery observations, and recovery; results are not inferred from headless data. |
| P2.6 — review gate | Present the vertical slice and gaps for user review. | User explicitly approves any next phase. No APK/AAB or publishing in this plan. |

Only one approved engine is implemented. Do not maintain parity code for unselected engines;
keep the benchmark comparison pages for regression/reference use.

## 4. Part 3 expansion outline

Part 3 may expand only after the Part 2 slice has passed its review gate. Proposed order:

1. Add shared modular buildings and the remaining eight destination loops in Founders
   District.
2. Add repeatable, accessible road/plot interactions and a family-safe progression/reward
   system without real-money commerce.
3. Produce per-district GLB/glTF bundles, LOD/HLOD, instancing/batching, compressed texture
   variants, and explicit resource disposal.
4. Add the next district only after its geographic, interaction, loading, asset, and
   performance budgets are approved.
5. Run long-session, save/recovery, low-memory, resize/background, accessibility, and
   physical-device checks on the named device matrix.

These are roadmap items, not existing features.

## 5. Part 1 risks and blockers

| Risk/blocker | Why it matters | Required response |
|---|---|---|
| No real Redmi A1 evidence | Current FPS is SwiftShader CPU output and cannot decide mobile performance | Run the phone guide and preserve raw observations before final engine approval if possible |
| Wonderland cannot be executed here | No measured visual/performance evidence; desktop editor is mandatory | Keep it explicitly untested; use a legitimate desktop/editor workflow only if user requests it |
| Benchmark is a small scene | A 48-plot map could have different draw calls, texture pressure, and loading behavior | Test representative production-style assets after engine approval |
| RUN31 raw request failures | Some runs recorded failed asset requests despite readiness; one PC console error exists | Investigate in the browser/device test harness; do not erase historic raw data |
| Adaptive target ambiguity | Low auto-mode p95 trigger is 50 ms while a 30 FPS average target is 33.3 ms/frame | Define acceptance with average FPS plus p50/p95/long-frame thresholds; treat each separately |
| No game persistence/localization systems | Progress and Persian UX are not present in benchmark pages | Implement and test as independent modules in Part 2 |
| No dependency lock/build manifest | Current browser harness relies on Playwright and a hard-coded global module path | Add reproducible project tooling only after engine approval, using free dependencies and no paid service |
| License/vendor terms can change | Wonderland is proprietary; service/editor pricing may change | Recheck official terms before adoption; retain vendored license notices |
| Asset budgets are not physical measurements | Browser APIs do not provide all GPU memory/temperature values | State measurement source and mark unavailable values honestly |

## 6. Cost, safety, and scope controls

- Part 1 uses documentation and the already available repository evidence; no new service,
  cloud build, paid asset, purchase, or credit is required.
- Keep the game standalone. Do not modify or integrate with Korosh Nova, Nora, Private
  Teacher, or any other repository.
- No APK/AAB, Expo EAS, Android packaging, deployment, or publishing.
- Any later in-game shop in the design uses only earned virtual currency unless a separate
  user-approved design explicitly changes that constraint; this plan adds no payment flow.
- Preserve all existing benchmark files, results, reports, and Git history.

## 7. Part 1 exit checklist

- [x] Existing benchmark, assets, profiles, license notes, RUN-35 package, Git branch and
  remote state audited.
- [x] Existing systems separated from missing production game systems.
- [x] World/district plan includes the requested 8×6 plot grid and nine functional places.
- [x] Three separate engine recommendations recorded without selecting an engine.
- [x] Part 2 sequence is explicitly blocked on user engine approval and Part 2 authorization.
- [ ] User reviews Part 1 and supplies the next instruction.
