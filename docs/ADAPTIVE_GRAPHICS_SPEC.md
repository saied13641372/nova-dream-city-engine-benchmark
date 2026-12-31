# ADAPTIVE GRAPHICS SPECIFICATION — RUN-30

**Source of truth:** `KOROSH_NOVA_TEACHER_DREAM_CITY_SPEC_v1.7_CHECKLIST_2026-12-31.md` (specification v1.7).
**Status:** Design / benchmark-planning document. Nothing in this file changes the RUN-28
comparison conditions (see §5 policy in the RUN-30 report and `ENGINE_COMPARISON_REPORT.md`).
**Minimum reference device:** Xiaomi Redmi A1 (Android Go, 2 GB RAM, MediaTek Helio A22,
PowerVR GE8320, 720p screen).

---

## 1. Goal

High visual realism approaching AAA open-world games, while keeping practical
performance on low-end Android devices. The city is rendered through an adaptive
graphics system that measures real frame time and lowers or raises quality within
controlled, user-visible profiles.

## 2. Graphics profiles

| Profile | Target | Shadows | Pixel ratio | Post FX | Texture budget | Notes |
|---|---|---|---|---|---|---|
| **Low** | **30 FPS on Redmi A1** (target, not yet achieved) | 512–1024, one caster or disabled if frame budget is exceeded | capped at 1.0 | none | ≤ 64 MB, 1024px max | First-run default on low-end devices |
| **Balanced** | 45–60 FPS on mid-range | 1024–2048, single caster | capped at 1.5 | none or cheap tone map | ≤ 128 MB, 2048px max | Default on mid-range |
| **High** | Max visual fidelity on capable hardware | 2048–4096, filtered | native | ACES + bloom, optional SSR-class effects | ≤ 256 MB, 4096px max | Desktop / flagship only |

Profiles must remain **user-selectable** and be selected automatically only on first
load (based on device capability probes), never silently switched during play.

## 3. Required adaptive systems (v1.7 direction)

Each item lists the acceptance criterion and how the benchmark will measure it.
Nothing below is claimed as implemented in the current RUN-28 prototypes; this section
is the plan for the next prototype generation.

1. **LOD / HLOD**
   - Per-object LOD chain (at least 3 levels) for buildings, trees, props; HLOD cluster
     proxies for whole city blocks viewed from far away.
   - Acceptance: no visible popping beyond a defined distance threshold; triangle count
     scales down with camera distance; measured via per-frame triangle counter.
2. **Instancing and batching**
   - All repeated vegetation, street furniture and windows use GPU instancing (engine
     native) or static batch meshes; draw-call budget per view documented.
   - Acceptance: draw calls for repeated assets scale with number of *unique* meshes,
     not instances; verified with engine draw-call counters.
3. **Texture compression and mipmaps**
   - GLB textures converted to device-supported compressed formats (KTX2/BasisU where
     supported, WebP/PNG fallback), full mip chain, anisotropy limited on Low.
   - Acceptance: GPU texture memory measured and within the per-profile budget (§2).
4. **Frustum and occlusion culling**
   - Engine frustum culling on; occlusion culling (portals or cell-based) for city
     districts where engine support allows; any engine gap documented, not hidden.
   - Acceptance: culled-object count per frame reported; frame cost drops when looking
     away from dense districts.
5. **Region-based asset streaming**
   - City divided into neighborhoods; assets load per region with distance- and
     camera-direction-based priority; nothing large downloads without need.
   - Acceptance: cold-start downloads only the entry region; region switch loads its
     own bundle; network requests logged and audited.
6. **Memory budgeting and resource unloading**
   - Hard JS-heap + GPU-texture budget per profile; least-recently-used far regions
     unloaded; loader reports and fails loudly (visible error state) when over budget.
   - Acceptance: heap and texture memory stay within budget across a scripted
     walk-through of the whole city; unload verified by counter decrease.
7. **Performance monitoring and controlled quality reduction**
   - Rolling frame-time monitor; if p95 frame time exceeds budget for N consecutive
     seconds the engine drops one quality step (never silently — HUD notification),
     and recovers upward after a stable period.
   - Acceptance: scripted stress walk triggers exactly one controlled downgrade; log
     records trigger reason and step.
8. **Stable frame time**
   - Frame-time stability tracked as p50/p95/p99 and long-frame count; Low profile
     target: **30 FPS in the controlled benchmark scene on Redmi A1**.
   - **This target is NOT claimed achieved.** No physical-device measurement has been
     performed in RUN-28/29/30; all current numbers are headless SwiftShader runs and
     are labeled as such.
9. **Touch responsiveness**
   - Input-to-visual latency target ≤ 100 ms p95 on Redmi A1; measured with an
     on-screen touch-test overlay (timestamp of touch event vs next rendered frame).
10. **Separate neighborhoods with controlled loading boundaries**
    - Loading screens/toasts only at boundaries; interaction disabled while a boundary
      load is in flight; partial loads never block the current region.

## 4. Benchmark policy for the adaptive system

- The RUN-28 comparison (Babylon.js vs PlayCanvas vs Wonderland) stays unchanged;
  adaptive systems are a **shared spec** applied to all engines equally in the next
  benchmark generation. No engine receives better assets or easier conditions.
- Evidence classes (must be labeled on every result):
  - `AUTOMATED-BROWSER` — scripted real-browser run (desktop hardware).
  - `HEADLESS-SIMULATED` — headless SwiftShader run (current RUN-28 results class).
  - `PHYSICAL-DEVICE` — actual Redmi A1 measurement (**not performed yet**).
- Any physical-device claim requires the device session log, browser/OS version and
  screen recording or screenshots from the device.

## 5. Honest status (2026-12-31, RUN-30)

| Item | Status |
|---|---|
| This specification written | Done (documentation only) |
| Profiles Low/Balanced/High implemented in prototypes | Not implemented |
| LOD/HLOD, streaming, memory budget, auto quality reduction | Not implemented (planned) |
| 30 FPS Low-profile target on Redmi A1 | **Target only — NOT achieved, NOT measured** |
| Redmi A1 physical test | **NOT TESTED** |

Cross-references: current implemented profiles — `docs/PHASE4_GRAPHICS_PROFILES.md`;
current measured results (headless, labeled) — `docs/PHASE5_BENCHMARK_RESULTS.md`;
Wonderland access limitation — `docs/PHASE3_WONDERLAND_LIMITATION.md` (unchanged).
