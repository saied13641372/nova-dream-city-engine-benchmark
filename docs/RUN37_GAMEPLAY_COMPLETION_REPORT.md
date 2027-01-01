# RUN-37 — Gameplay implementation report

## Delivery status

**Partial standalone web-game prototype — not a completed game or release.** RUN-36 was
committed and verified on `origin/main` before this phase began. RUN-37 keeps the
repository independent; no other project, production backend, APK/AAB, deployment, or
engine selection was introduced.

The 8×6 Founders District is now described once in `game/core/CityWorld.js`. Babylon.js
and PlayCanvas each have a separate source renderer that builds the same low-poly city
shape. The original benchmark pages and their GLB remain present and unchanged; the new
game scene is generated from source and does not load that benchmark GLB.

## Implemented and independently checked

The following behavior has focused Node tests in `tests/game.test.js`:

- Exactly 48 unique plot IDs and nine named city destinations.
- A persistent player-owned starter home, plot occupancy, local location discovery and
  map/entrance state.
- Material inventory checks and consumption when a construction project starts;
  occupied/invalid plot rejection; timed progress and completion transitions.
- Local purchases/sales, currency debits/credits, transaction records, retry
  idempotency keys, and an explicit pending queue with `serverStatus: "not-submitted"`.
- Property/vehicle/pet ownership transitions, entry/exit, vehicle movement validation,
  pet feeding and deterministic, infrequent pet movement updates.
- Mission reward-once handling, reward-capacity checks, save/load of the starter home and
  pending transaction queue, and progression achievement/unlock-once behavior.
- Game adapter method shape for movement, placement previews, property entry and
  lifecycle, plus service-worker precache entries for the new modules.

## Implemented in source; renderer/UI not independently exercised

- Persian RTL panels for the city map, construction, housing, shop, inventory, missions,
  pets/vehicles, achievements, settings and character outfit color.
- Separate Babylon.js 9.33.0 and PlayCanvas Engine 2.24.3 procedural geometry for the
  district boundary, plots, roads, landmarks, starter home, player marker, builds,
  vehicles and pets. Babylon uses mesh picking; PlayCanvas uses projected object
  selection. Both builders listen to common game events.
- Touch movement, camera orbit/zoom, contextual landmark navigation, house interior
  views, construction preview/rotation, vehicle controls and a graphics selector.
- Optional date-keyed daily activities and a weekly exploration mission. No missed-day
  penalty or reward removal is implemented.
- Local save persistence, service-worker shell/runtime caching, offline indicator and
  lifecycle save hooks. The Android host already has a source-level local WebView bridge.

These entries are code-inspection findings, not browser rendering, WebGL, device or
Android verification.

## Four-state requirement checklist

| Given to AI | Implemented according to source | Independently verified | Remaining or blocked |
|---|---|---|---|
| Playable 48-plot city with nine required destinations, roads and boundaries | Shared 8×6 plot/destination data and procedural builders in both executable adapters | Plot count, unique IDs, destinations and visit state have unit tests | Renderer output, visual fit, collision and city feel not browser/device-tested; school/library/park/shops have limited panel actions, not complete location-specific gameplay |
| Movement, touch camera, selection and building interaction | D-pad movement, camera gesture code, pick metadata, location navigation and interior camera source | Adapter API shape and city-state transitions only | Babylon/PlayCanvas pointer behavior, movement quality and visual interaction not run |
| Starter home, property, upgrades, furniture and appearance | Starter plot, property purchase/upgrade, furniture ownership/placement state and outfit color state/UI | Save/state system tests cover connected ownership logic | Actual interior furnishing/appearance rendering not browser-verified; no full character/clothing customization |
| Construction, materials, previews, rotation and completion | Material consumption, plot validation, preview APIs, timed build state and upgrades | Construction inventory/plot/progress transition tests pass | Road/infrastructure placement, production machinery and construction animation absent; renderer preview not visually checked |
| Shop, categorized inventory, currency and transactions | Local materials/furniture/vehicles/pet catalog, buy/sell, ownership and append-only transaction/pending-key records | Economy, duplicate-key and save/load tests pass | No trusted server or final transaction authority; no transaction synchronization endpoint |
| Vehicles and machinery | Locally owned vehicles, enter/exit, bounded acceleration/brake/steering and collision rejection | Vehicle ownership/drive model test passes | No tested renderer-follow behavior, wheel/vehicle animations, production machinery or physics engine |
| Animals and pets | Cat/rabbit ownership, feeding, hunger decay and low-frequency deterministic movement | Adoption, feeding, persistence and update tests pass | No tested rendered habitat, animal animation or broader animal simulation |
| Missions, daily/weekly rewards and progression | Optional date-keyed tasks, unique mission/achievement credits, XP levels and selected unlocks | Reward de-duplication and achievement gating tests pass | No special district-unlock mission or active additional district; rewards/progression remain local and client-editable |
| Offline play and safe pending changes | Local save, same-origin asset cache, `not-submitted` transaction state and idempotency key queue | Save/queue and service-worker source-unit tests pass | No offline browser session/reload test and no sync/reconciliation implementation |
| WebView connection and all three engine candidates | Independent Android source shell retained; Babylon/PlayCanvas adapters build separate scenes; Wonderland retained with explicit missing-runtime failure | Source and adapter-contract checks only | No Gradle/Kotlin/emulator/WebView test; Wonderland needs official Editor-exported runtime |
| Redmi A1 performance and stability | Low graphics profile remains available | No physical-device evidence | FPS, memory, heat, battery, touch, rendering and crashes require real hardware |

## Engine and transaction boundaries

- No production engine was selected. Babylon.js and PlayCanvas render-source implementations
  are separate; neither was launched in a browser for RUN-37.
- Wonderland Engine 1.6.1 remains selectable as a candidate but is not a renderer here:
  the repository lacks a legitimate Editor-exported runtime. No authentication or license
  boundary was bypassed.
- The game has no trusted server. Local wallet/economy changes are explicitly labeled as
  local and unsent. An idempotency key is persisted for future reconciliation, but no
  network synchronization or authoritative purchase is claimed.

## Changed files

The complete exact changed-file list for this delivery is recorded in
`docs/RUN37_TEST_RESULTS.md` and the Git commit. Primary additions are:

- `game/core/CityWorld.js`, `CitySystem.js`, `CharacterSystem.js`, `ProgressionSystem.js`
- `game/engine/BabylonCityBuilder.js`, `PlayCanvasCityBuilder.js`
- Four RUN-37 reports under `docs/`

## Device/build restrictions

No Android packaging, APK/AAB, EAS, deployment, publishing, paid service or secret was
used. The Android source shell and phone test remain **NOT TESTED**. See
`docs/RUN37_REMAINING_BLOCKERS.md` before interpreting this prototype as complete.

## Git delivery

RUN-37 implementation commit `0177fe3dd11f717326b1aa471d07adce2cc78b23` was pushed to
the independent repository's `main` branch. A fetch verified that `HEAD` and
`origin/main` both matched this commit before this report's delivery metadata update.
