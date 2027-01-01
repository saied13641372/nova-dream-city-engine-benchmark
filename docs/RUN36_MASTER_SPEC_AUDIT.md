# RUN-36 — Master specification audit (game scope only)

**Repository:** `saied13641372/nova-dream-city-engine-benchmark`
**Audit baseline:** commit `d9ec00feccff3ac3a51e8f7e64ad976fb8aa63c9` on `main`.

## Audit boundary and method

This audit covers only NOVA DREAM CITY game requirements. Private Teacher and other
applications are excluded. The referenced complete master-specification document
(including sections 11–18, 30, and 44–46) is **not present in the repository**. The
requirements below are therefore those explicitly supplied in RUN-36 and the earlier
NOVA DREAM CITY project instructions, compared with the actual source, assets, reports,
and tests. This is not a claim that an unavailable master document was inspected.

Repository facts checked include `game/`, `engines/`, `shared-assets/`, `docs/`,
`tests/`, `android-shell/`, the RUN-35 package, Git history, and existing engine reports.
The current source history is preserved; no other repository was accessed.

## Four-state checklist

“Given to AI” records scope supplied in the RUN-36 request. “Implemented” is based on
code/assets, not a plan. “Independently verified” identifies actual automated or
reproducible checks. Anything not demonstrated is explicitly remaining or blocked.

| Game requirement | Given to AI | Implemented in repository evidence | Independently verified | Remaining or blocked |
|---|---|---|---|---|
| Independent Persian mobile web-game shell | Yes | `game/index.html`, `game/styles.css`, `game/game.js` provide an RTL responsive shell | Syntax and local HTTP checks; not visually inspected in a browser | Browser and phone layout/accessibility testing |
| Actual city and required destinations | Yes | Only the original small benchmark GLB: `shared-assets/models/dream-city.glb`; no production city/destination meshes | GLB path and delivery checked in prior package tests | City map, buildings/interiors, destinations and gameplay scene missing |
| Player/camera and touch | Yes | Babylon and PlayCanvas adapters load a shared scene; touch movement and camera inputs are limited prototypes | Adapter lifecycle contract and source/syntax checks | Object picking, collision, a player character, browser/device gestures and camera behavior |
| Properties, customization and building | Yes | State systems in `game/core/WorldSystems.js` and `game/core/Systems.js`; UI panels in `game/game.js` | Node tests cover ownership and construction/material consumption | No actual preview rendering, furniture model placement, house interior, clothing or garden scene |
| Inventory and local economy | Yes | Local material/furniture state, buys/sells and transaction records | Node unit coverage | No trusted server authority; local prototype transactions are not server-final |
| Vehicles and animals | Yes | Ownership, enter/exit, damage, adoption, care and hunger models | Node unit coverage | No vehicle driving/physics/machinery scene; no rendered animal AI/animation |
| Missions, rewards and progression | Yes | Small data-driven mission set and idempotent `rewarded` guard in `game/core/MissionSystem.js` | Node tests cover one mission reward and duplicate completion | No daily/weekly system, broad activities, achievement/unlock graph or content balancing |
| Save/load and local persistence | Yes | Version-1 localStorage save, validation and backup in `game/core/SaveSystem.js` | Node round-trip/corrupt-data checks | Browser/WebView refresh, quota, migration and crash-recovery testing |
| Three engine candidate interface | Yes | Common `EngineAdapter` contract; separate Babylon, PlayCanvas and Wonderland adapter files | Node contract test; tests do not execute vendor renderers | Browser/WebGL runtime tests; Wonderland editor export absent |
| Loading/error recovery and diagnostics | Yes | Progress/error surfaces, retry buttons and adapter diagnostic snapshots | Unit/syntax/HTTP checks | Browser-visible recovery and measured renderer statistics |
| Three graphics profiles/adaptation | Yes | `game/core/GraphicsSystem.js`; Babylon shadow/effect and PlayCanvas resolution/shadow settings | Node profile/hysteresis tests | Visual delta, calibrated thresholds and device profile behavior |
| Progressive assets/offline web | Yes | `game/core/AssetManager.js` and root `service-worker.js` implement same-origin versioned cache, progress and engine-on-demand loads | Unit cache test; service worker syntax only | Browser offline/upgrade/cache-quota test |
| Independent Android WebView shell | Yes | Source and Gradle staging under `android-shell/`; appassets URL, secure origin-scoped message listener, back/lifecycle/network hooks | Code inspection only | Android build/emulator/WebView validation intentionally not run |
| Local development/future production separation | Yes | Local static server remains independent; Android shell stages bundled local files; no production host configured | Path and syntax inspection | User-approved production hosting decision/configuration |
| Redmi A1 acceptance | Yes | Device procedure and reporting fields exist in RUN-35 docs | No physical-device evidence for RUN-36 | Redmi A1, Android/WebView versions, FPS, memory, touch, battery, thermals are NOT TESTED |
| Privacy and project isolation | Yes | No game network API, secret, or cross-project dependency added | Narrow secret-assignment scan; paths and Git scope inspected | Independent security review and Android runtime review remain advisable |

## Existing assets and prior evidence

- Babylon.js 9.33.0 and PlayCanvas Engine 2.24.3 are vendored locally. Their original
  benchmark pages and results remain unchanged.
- Wonderland Engine 1.6.1 has an import specification/reference component but no
  Editor-exported runtime. The RUN-36 adapter fails clearly instead of pretending to
  render.
- Shared benchmark GLB is a compact stylized prototype, **not** the proposed 48-plot
  city. Previous SwiftShader/HTTP/ZIP evidence is not Android rendering evidence.
- The repository contains no complete master-spec document corresponding to the section
  numbers referenced by the request. Obtain that source if a line-by-line audit is needed.
