# NOVA DREAM CITY — Master Game Architecture

**Status:** Part 1 design baseline plus RUN-37/38 prototype notes below. This is not a
completed game or an engine selection.
**Repository:** `saied13641372/nova-dream-city-engine-benchmark`
**Audit baseline:** 2027-01-01, `main` at `8189f582a197326e74254388d3289d1b8ea7dde5`;
local and `origin/main` matched before this document was created.

## 1. Product and repository boundary

NOVA DREAM CITY is planned as an independent, family-friendly 3D city-building and
exploration game. The checked-in code is currently an engine benchmark and technical
prototype, **not** the complete game. `game/core/` contains shared gameplay prototype
modules; `game/engine/` contains separate Babylon.js and PlayCanvas renderer prototypes
and a Wonderland adapter that reports its missing runtime. These are not production
systems. No engine is selected, and no APK/AAB or published build is authorized by this
plan.

This repository is the sole project boundary. Do not copy, merge, connect, or share game
code/assets/state with another repository. The original Part 1 baseline described the
architecture and design; RUN-37/38 prototype work is separately authorized and does not
approve integration or choose a production engine.

## 2. Verified baseline and reuse

### Existing technical foundation

- **Babylon.js:** RUN-28 and RUN-31 browser pages load the shared GLB and scene spec.
  Babylon.js 9.33.0 and its glTF loader are vendored with an Apache-2.0 license. The
  code-first renderer implements orbit/walk cameras, selection, vehicle animation,
  profiles, diagnostics, prototype vegetation LOD, and adaptive-profile prototype.
- **PlayCanvas:** RUN-28 and RUN-31 engine-only browser pages use PlayCanvas 2.24.3,
  vendored with its MIT license. The RUN-31 page uses a custom non-multisampled WebGL2
  context to work around a SwiftShader presentation issue; it does not establish how
  that issue behaves on a real Android GPU.
- **Wonderland Engine:** an import specification, reference vehicle component, and
  limitation notes exist. No editor-built runtime, playable page, or measured result
  exists. The editor workflow requires a desktop GUI unavailable in this environment.
- **Shared scene:** `shared-assets/models/dream-city.glb` is 912,772 bytes and contains
  embedded texture images; `shared-assets/scene.json` is the shared lighting, camera,
  vehicle, profile, and adaptive-prototype specification. Source textures, a procedural
  Python generator, an asset manifest, and asset/license notes are also present.
- **Benchmark evidence:** RUN-28 and RUN-31 summaries, raw JSON records, screenshots,
  interaction tests, and a Playwright/SwiftShader harness are checked in. RUN31 raw
  records agree with the merged summary for readiness and cold-start medians. They also
  record failed requests across runs and one PlayCanvas console error; consult the raw
  evidence rather than interpreting “ready” as a completely clean run.
- **RUN-35:** the compact Android ZIP, sidecar and internal checksum manifest, Persian
  Termux guide, and Persian results form are present. They verify the package and local
  asset paths; they do **not** establish WebGL rendering on a phone.

### Reuse without treating prototypes as production systems

Reuse the shared scene values, generated geometry/material source, GLB/glTF asset path,
engine licenses, RUN-31 test scenarios, graphics-profile names, diagnostics vocabulary,
and Redmi A1 test procedure. Reuse the benchmark pages as references and regression
fixtures, not as the game bootstrap or final game architecture. Keep the historic RUN-28
and RUN-31 comparison conditions/results intact.

### Verified gaps and missing evidence

- The current GLB is a small test scene: rolling terrain, one straight road, three simple
  residential buildings, 14 trees, eight bushes, and one vehicle. It is not the city map
  in this plan.
- RUN-37 added an 8-by-6 prototype plot map and partial local city/economy, construction,
  home, pet, mission, progression and save systems. It is not the production world or a
  complete implementation of those systems. There is no district streamer, trusted
  transaction backend, production player controller, full NPC/animal simulation, or
  complete content progression.
- A prototype game module tree, package manifest, Persian RTL UI, and Node test suite now
  exist. There is no bundler/build pipeline, audio manager, production content database,
  or comprehensive browser/device test suite.
- RUN-33, RUN-34, and a separate RUN-35 report are absent from the current tree and
  tracked history. The latest RUN-35 delivery is the package/docs in commit `8189f58`.
  `scripts/serve.sh` exists; `scripts/server_static.js` and
  `scripts/test_serve_static.js` do not.
- The harness is headless SwiftShader evidence only. This environment has no available
  Playwright/Puppeteer installation or Chromium executable for another browser run, and
  no Redmi A1 or other physical device is attached. No additional rendering or device
  benchmark was possible during this audit.

## 3. Architecture principles

1. **One engine after approval:** domain/gameplay data is separated from rendering; after
   the user chooses an engine, implement one engine adapter, not three parallel games.
2. **Districts are content units:** stable IDs and manifests describe assets, boundaries,
   interactions, budgets, and dependencies. A district can load, unload, and recover
   without resetting the rest of the save.
3. **Data-driven, not button-driven:** visible interactions map to explicit commands and
   state changes. Hide or label unavailable features; never ship decorative controls that
   do nothing.
4. **Mobile-first budgets:** use WebGL2 as the required baseline until device tests prove
   otherwise. Treat WebGPU as optional and unmeasured. Avoid GPU-heavy effects as defaults.
5. **Offline by design:** all first-play assets and engine runtime are local. A versioned
   service worker/cache now covers the web-game shell and same-origin assets; browser
   offline/reload behavior and storage-quota recovery still need verification.
6. **Visible failures:** loading, missing assets, save failures, and graphics fallback
   produce recoverable, user-readable state. Do not convert errors into successful-looking
   defaults.
7. **Safe, private, family-friendly:** no real-money shop, third-party account, analytics,
   or personal-data collection is part of this foundation. Any later change needs separate
   approval and a privacy review.
8. **Persian-ready:** user-visible strings come from locale resources. Persian layouts use
   RTL direction and right-aligned text, while numbers, engine diagnostics, and controls
   retain deliberate readable ordering.

## 4. Runtime layers and module responsibilities

The names below are proposed boundaries, not existing files. Keep modules small and give
each layer a narrow interface.

| Layer | Responsibility | Must not own |
|---|---|---|
| `app/bootstrap` | capability probe, configuration, startup/shutdown, loading/error shell | quest or district rules |
| `core/domain` | player profile, plot/district state, quest/progression rules, item ownership | engine objects or DOM |
| `platform/input` | touch/mouse/keyboard normalization, pointer ownership, cancellation | object-specific actions |
| `engine/<approved-engine>` | canvas, scene graph, materials, rendering, raycast, resource disposal | save-file policy or game economy |
| `world/catalog` | versioned district/POI/asset manifests and world coordinates | runtime GPU resources |
| `world/runtime` | district bounds, load queue, transitions, activation/unload and rollback | UI rendering |
| `gameplay/interactions` | selected target, context action, validation, command result | hidden or simulated buttons |
| `gameplay/quests` | objectives, prerequisites, rewards, completion state | renderer/UI layout |
| `assets` | local GLB/glTF, textures, audio, shared materials and import validation | engine-global singletons |
| `graphics` | named profiles, capability limits, user choice, telemetry and graceful fallback | unannounced quality changes |
| `persistence` | versioned save snapshots, migrations, write queue, corruption recovery | engine object serialization |
| `ui` | HUD, menus, dialogs, accessibility, localization and RTL layout | world state as its source of truth |
| `audio` | sound/music lifecycle, mute and focus handling | gameplay progression |
| `diagnostics` | structured errors, frame/load counters, device-test export | user secrets or personal data |

Use browser ES modules and existing plain-JavaScript evidence for the first prototype
unless the selected engine's tooling demonstrates a concrete reason to add TypeScript or a
bundler. Do not add a framework or dependency during Part 1.

### Runtime flow

`bootstrap → capability/profile setup → load core catalog → load entry district →
instantiate player/camera → enable interactions → play → checkpoint/save → unload or exit`.

Each transition is an explicit state (`booting`, `loading`, `ready`, `transitioning`,
`recoverable-error`, `fatal-error`, `saving`, `exiting`). Input that could affect world
state is disabled during a district transition, but a clear cancel/retry path remains.
Unloading follows an ownership ledger: district-owned meshes, textures, audio, listeners,
and references are released together; the active district stays usable if the next district
fails to load.

## 5. Stable data contracts

Define engine-neutral records before rendering them:

- **District manifest:** `id`, schema version, world bounds, entry/exit points, terrain and
  environment profile, roads/paths, asset references, POIs, interaction definitions,
  dependencies, Low/Balanced/High budgets, load priority, unload policy, and expansion
  links.
- **POI:** stable `id`, district, plot footprint, entrance/interaction anchor, localized
  display name/description, allowed actions, unlock prerequisites, and completion state.
- **Interactable:** stable `id`, object type, action IDs, range, cooldown if needed, and
  feedback. Render mesh names are not persistent IDs.
- **Quest:** localized steps, explicit triggers, prerequisite state, repeatability,
  deterministic reward, and recovery/checkpoint behavior.
- **Save snapshot:** schema version, last district/checkpoint, plot ownership/upgrades,
  player customization, earned inventory/currency, quest state, achievements, settings,
  and last-write metadata. Persist game IDs/values only; never serialize engine objects.

The proposed local persistence backend is IndexedDB, with atomic versioned snapshots,
migrations, debounced checkpoint writes, and one last-known-good copy. If storage is
blocked/full/corrupt, explain the issue and keep the current session playable where
possible. No cloud synchronization is planned.

## 6. Mobile input and interaction contract

- **Orbit mode:** one-finger drag rotates; pinch changes zoom; camera pitch/radius stay
  inside world limits.
- **Tap/select:** recognize a tap only after release with movement below a small,
  calibrated threshold; a drag is camera motion, never a selection. Only one active
  pointer gesture owns the canvas; UI buttons do not leak pointer events to the world.
- **Walk mode:** separate movement and look regions/controls; expose a reachable virtual
  movement control and keep camera-look drag distinct.
- **Context actions:** selection opens a contextual action surface with real actions,
  disabled reasons, and cancel/back. Every action validates distance, state, and
  prerequisites before executing.
- **Feedback:** selection highlight, localized label, and action result are visible;
  focus/selection clears predictably on mode or district changes.
- **Accessibility:** adjustable sensitivity, readable touch targets, reduced-motion
  option, and non-color-only state cues.

RUN-31 pointer automation is useful regression coverage, but it does not verify physical
touch latency, gesture conflicts, one-handed reach, or accidental taps.

## 7. Graphics, assets, and operational targets

Keep the current `Low`, `Balanced`, and `High` labels for planning, but calibrate values
on real hardware. The current scene spec's Low adaptive trigger of 50 ms p95 is **not**
proof of its separate 30-FPS target: 30 FPS corresponds to a 33.3 ms average frame budget.
The product acceptance test must state both metrics, capture p50/p95 and long-frame counts,
and avoid claiming success from the adaptive threshold alone.

Provisional targets (not measured/approved product facts):

| Target | Low | Balanced | High |
|---|---:|---:|---:|
| Sustained average frame rate | ≥30 FPS on Redmi A1 | ≥45 FPS on agreed mid-range reference | ≥60 FPS on agreed capable reference |
| District GPU texture budget | ≤64 MB | ≤128 MB | ≤256 MB |
| Frame stability report | p50, p95, p99 and >50 ms frames | same | same |
| Resolution/effects | capped resolution, no bloom, minimal shadows | moderate scale, one shadow path | native scale, optional expensive effects |

Texture-memory APIs are not reliably exposed to web pages; establish a measurement method
before claiming these budgets. Propose a per-district compressed first-load target after
the selected engine/device test; the current engine and GLB payloads are only a small-scene
baseline.

Use local glTF/GLB and an engine-neutral manifest. Repeated trees, lights, windows, and
street furniture should share materials and use instancing/batching where verified.
Generate LOD/HLOD, KTX2/Basis or supported compressed textures, collision proxies, and
region bundles as distinct pipeline outputs. Keep source assets and licenses; validate
exports for stable IDs, dimensions, bounds, missing references, and texture budgets.

Proposed naming examples:

- District: `district_<district-id>_<content-version>.glb`
- Building: `bld_<building-id>_<part>_lod<level>.glb`
- Prop: `prop_<category>_<variant>_lod<level>.glb`
- Texture: `tex_<material>_<map>_<resolution>.<format>`
- Gameplay IDs use lower-case stable slugs, never translated labels or mesh indices.

## 8. Errors, security, and quality gates

- Validate manifests and save schemas before loading; reject path traversal and unknown
  asset IDs.
- Report the failing district/asset and offer retry/return-to-city actions. Do not silently
  continue with an empty scene or a fake success state.
- Keep benchmark diagnostics opt-in in the game; log aggregate performance only, without
  credentials, personal data, or network transmission.
- Check keyboard, pointer, touch-cancel, resize, visibility-change, low-memory, and repeated
  enter/exit lifecycle paths.
- Preserve separate benchmark pages and results; game acceptance results must use a
  versioned fixed test route and be labeled headless, desktop-GPU, or physical-device.

No visual target is equivalent to GTA 6. The goal is a coherent, attractive, original art
direction that can be measured and scaled to the actual device budget.

## 9. Part 1 decision gate

The original production architecture leaves the final rendering engine unselected.
RUN-38 Part 1 explicitly authorized non-production comparison adapters for all three
candidates; that prototype work does not constitute a production engine choice. A
production implementation phase starts only after the user:

1. reviews the engine comparison in [`ENGINE_FINAL_DECISION.md`](./ENGINE_FINAL_DECISION.md);
2. names and explicitly approves one engine; and
3. authorizes Part 2.

Until then, do not treat the candidate adapters as production renderers, build APK/AAB,
create publishing flows, or integrate with other projects.
