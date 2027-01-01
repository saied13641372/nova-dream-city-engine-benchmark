# NOVA DREAM CITY — World Design Master

**Status:** conceptual world and district specification for Part 1. RUN-37 added a
procedural 48-plot district prototype, but it is not the production map, and its renderers
have not been independently verified in a browser or on a device.

## 1. World promise and art direction

Build an inviting, bright, lived-in city for calm exploration, creative planning, learning,
collecting, and short friendly missions. The visual reference is high-quality open-world
craftsmanship, not a claim of technical equivalence to GTA 6. Keep the project original,
nonviolent, age-appropriate, and visually coherent.

The city should feel inhabited through readable architecture, vegetation, street details,
changing but inexpensive ambient cues, purposeful destinations, and feedback to player
actions—not through decorative buildings or idle button rows.

## 2. World structure and district boundaries

The world is a set of independently loadable districts connected through named gateways.
The initial playable unit is **Founders District**. Future districts extend its boundary;
they are not loaded into memory just because they appear on a distant map.

Every district manifest must define:

1. stable district ID, geographic bounds, entry/exit anchors, and its map thumbnail;
2. road, sidewalk, pedestrian, and plot layout;
3. terrain, sky, vegetation, lighting, and environment profile;
4. unique/shared asset inventory and compressed download, triangle, draw-call, and texture
   budgets for each graphics profile;
5. loading priority, transition UI, cancellation, retry, unload, and shared-asset retention;
6. POIs, interaction points, quest hooks, unlock requirements, and save checkpoints; and
7. an expansion seam that does not invalidate saved plot/quest IDs.

### District roadmap

| District | Geographic boundary and route concept | Environment and interactions | Provisional **Low** asset budget for this loaded district | Expansion direction |
|---|---|---|---:|---|
| **D0 — Founders District (initial)** | Bounds `x[-128,128], z[-100,100]`; 8×6 buildable plots; perimeter loop, two cross-avenues, local connectors; pedestrian plaza in center | Gentle, mostly level urban terrain; square, home, school, library, park, animal garden, earned-item shop, achievements, mystery entrance | ≤120k visible triangles; ≤200 draw calls; ≤64 MB GPU textures; ≤12 MB compressed district-only assets | Stable initial 48-plot map; side gateways reserved for later districts |
| **D1 — Garden & Living Quarter** | West adjacency `x[-384,-128], z[-100,100]`; residential streets terminate at a green loop and return path | Gentle residential slopes, planted yards, tree-lined play areas; plant-care and neighborhood tasks | ≤75k visible triangles; ≤120 draw calls; ≤48 MB GPU textures; ≤8 MB compressed district-only assets | Additional house styles and park links |
| **D2 — Learning Quarter** | North adjacency `x[-128,128], z[-356,-100]`; slow campus loop with pedestrian-first inner routes | Mostly level campus ground, shaded courtyards, small gardens; learning buildings, science/art activities, library extension, school missions | ≤80k visible triangles; ≤140 draw calls; ≤48 MB GPU textures; ≤8 MB compressed district-only assets | Modular classrooms and activity courtyards |
| **D3 — Nature Preserve** | South-west adjacency `x[-384,-128], z[100,356]`; low-speed perimeter road and walk-only trails | Rolling natural terrain, grass, habitat planting, accessible low-gradient trails; animal care, viewpoints, nature observation tasks | ≤90k visible triangles; ≤140 draw calls; ≤64 MB GPU textures; ≤8 MB compressed district-only assets | New habitats and accessible trail branches |
| **D4 — Mystery Outskirts** | East adjacency `x[128,384], z[-100,100]`; signed path from city edge to bounded mission cells | Low rolling outskirts, rock gardens and sheltered puzzle spaces; nonviolent puzzles, discovery, collection, and story missions | ≤80k visible triangles; ≤150 draw calls; ≤48 MB GPU textures; ≤8 MB compressed district-only assets | New cells unlock one at a time; no giant always-loaded landscape |

The plot field is 192 m × 144 m before road corridors; district bounds include roads and
transition edges. Budget values are proposed per-district Low caps, not measured device
capacity or current scene metrics. Balanced/High use the project profile budgets in the
architecture spec and must still be validated on hardware. Load D0 initially; future
districts are loaded on gateway request, with at most the next boundary cell prefetched.
If a district fails to load, retain D0 and provide retry/return. Each future district gets
its own versioned manifest before asset production. The table is a plan, not evidence that
these districts exist.

## 3. Founders District — 8-by-6 plot map

The design constraint is **8 columns × 6 rows = 48 square buildable plots**. A plot is
provisionally 24 m × 24 m for a 192 m × 144 m plot field. Roads are separate corridors,
not extra plots. Four plot pairs make each 2×2 macroblock; a road and sidewalks separate
macroblocks. Use 12 m carriageways on avenues and 7 m on local streets, with a provisional
2 m sidewalk on each side. These dimensions are planning values and must be checked against
camera, building, vehicle, and touch-scale prototypes before content lock.

```text
                         NORTH
             A B       C D       E F       G H
          +---------+---------+---------+---------+
Rows 1–2  |  homes  |  school | library |  shop   |
          +=========+=========+=========+=========+
Rows 3–4  |  park   | student |  square | trophies|
          |         |   home  | + city  |  hall   |
          |         |         |   hall  |         |
          +=========+=========+=========+=========+
Rows 5–6  | animals | mystery | services| reserved|
          | & pets  | & quests| /entry  | growth  |
          +---------+---------+---------+---------+
                          SOUTH
```

`A–H` are the eight plot columns, `1–6` the six plot rows. Each labeled macroblock
contains 2×2 plots. `+` and `=` denote the avenue/local-street corridor and paired
sidewalks around the block; the exterior also has a perimeter loop. Provide intersections
at block boundaries, raised or marked pedestrian crossings, curb ramps, and traffic-free
access through the square and park. The map is an initial spatial plan; the individual
plot-to-building assignments can be changed before implementation while keeping the 8×6
constraint and nine required destinations.

### Macroblock use

- **North-west homes:** repeatable residential/building plots; shared modular house kit.
- **North-centre-west school:** school on one plot, safe arrival court and play yard on
  adjacent plots.
- **North-centre-east library:** library entrance, reading garden, and a quiet path link.
- **North-east shop:** item preview and earned-currency counter; no real-money checkout.
- **Middle-west park:** play lawn, loop path, seating, and at least one playable activity.
- **Middle-centre-west student home:** one private home plot with adjacent garden space.
- **Middle-centre-east central square + city hall:** city hall occupies a readable plot;
  remaining space forms the central plaza and public mission/map board.
- **Middle-east hall of achievements:** display hall and small forecourt.
- **South-west animal garden:** bounded pet-care and animal observation area.
- **South-centre-west mystery/mission land:** visible, gated mission entrance with a
  return route; keep mystery content family-friendly and nonviolent.
- **South-centre-east services/entry:** visitor gateway, navigation, and future district
  transition footprint.
- **South-east reserved growth:** empty plots with a clear future connection; do not fill
  them with decorative placeholders.

The whole macroblock grid should be readable from the initial elevated camera. Every
building entrance faces a sidewalk or pedestrian route; no plot should require walking
through traffic. Put mission and district signs at decision points, not at every corner.

## 4. Required places and actual gameplay purpose

| Place | Core purpose and real interaction |
|---|---|
| Central square and city hall | The hub shows a district map, accepted city tasks, civic milestones, and a route to unlocked destinations. A player can open the map, accept a task, or inspect a completed milestone. |
| Student's private home | A personal safe hub to change earned décor, review the next task, and save at a checkpoint. Furniture/decor actions update the room and save state. |
| City school | Short optional lessons and practical puzzles with clear instructions, retry, and completion feedback. No grades, penalties, or fake lesson buttons. |
| Knowledge library | Browse collected stories/facts, complete discovery tasks, and unlock a real journal entry. |
| Recreation park | Walk a loop, use a simple playable skill/observation activity, and rest at readable landmarks. |
| Animal garden and pet area | Observe animals, learn care routines, and complete non-harmful care tasks. Any pet interaction changes visible state and has a safe cancel/return. |
| Virtual item shop | Preview, compare, and acquire cosmetic/gameplay décor using earned in-game rewards. No real-money payment, gambling, loot boxes, or pay-to-win mechanics. |
| Achievements, medals, and trophies hall | Inspect unlocked awards and the exact action that earned each one; incomplete awards show a truthful requirement. |
| Mystery land and mission areas | Enter an unlocked bounded puzzle/story mission, receive contextual controls, make progress, and return to the city through an explicit exit/checkpoint. |

For each visible button define an action ID, preconditions, state change, user feedback,
failure/retry behavior, and test. If any are not implemented in a later build, hide the
button or label it unavailable. A button may not pretend to award an item, complete a
lesson, or enter an unbuilt location.

## 5. Roads, movement, and navigation

- Use one coordinate convention across map, models, collision, and save data: world `+X`
  east and `+Z` south; plot IDs are stable (`FD-A1` through `FD-H6`) and independent of
  mesh names.
- A perimeter loop connects entry/exit gateways. Cross-avenues separate macroblock rows;
  north/south local connectors separate macroblock columns. Keep intersections simple and
  sight lines open.
- Roads include curb edges, simple markings, crossings, and a distinct sidewalk material.
  Use a restrained palette; no overly glossy road reflections.
- Pedestrian paths connect every entrance to the plaza and transit/entry points. The square,
  park, school arrival court, library garden, and animal paths are pedestrian-first zones.
- Add consistent lamp posts, benches, bins, signs, low planters, crossing markers, and
  trees. Reuse modular assets and material atlases.
- A map/compass can highlight the selected destination and next active objective. It must
  show the actual walkable route, not just a decorative marker.

## 6. Building and environment standards

Buildings use consistent real-world scale, a visible street-facing entrance, facade,
window/door geometry or well-authored materials, roof, collision/access bounds, and at
least one functional interior or an explicitly interactive exterior. Each building has a
stable ID and a modular shell/interior/prop composition; reusable modules are shared, not
copied as separate large files.

Environment modules cover terrain, roads, sidewalks, plaza, buildings, trees, grass,
rocks, street furniture, sky, daylight, ambient/directional lighting, and shadows. Keep
the welcoming daytime art direction consistent. Prefer baked/static ambient detail and
limited real-time shadow casters on Low; reserve expensive effects for measured-capable
profiles. Any weather or day/night variation is postponed until a low-end test proves its
cost and it has gameplay value.

## 7. Asset inventory and production pipeline

### Existing reusable sources

| Asset/system | Verified contents | Production gap |
|---|---|---|
| `dream-city.glb` | 140 m procedural terrain, one 130 m straight road, three detached building shells, paths, one car, 14 trees and eight bushes; 55 geometry records, 26,968 unique triangles, 912,772 bytes | No 8×6 grid/intersections, sidewalks/urban street kit, interiors, nine destination buildings, collision/LOD regions, or stable gameplay metadata |
| `scene.json` v1.1.0 | shared camera/light/vehicle, benchmark profiles, adaptive thresholds and prototype LOD spec | Not a district manifest or save/world state |
| `textures/` and embedded GLB images | eight generated source texture files; GLB includes the referenced image data | no compressed KTX2/Basis pipeline or explicit GPU texture budget |
| `scripts/build_assets.py` | procedural geometry/material generation with fixed seed, exports GLB/spec/manifest | Python dependencies are not declared in a checked-in requirements/lock file; script emits the benchmark scene, not production districts |
| `asset_manifest.json`, `ASSET_LICENSES.md` | counts and source/license records | needs per-district manifest, file hashes, physical dimensions, export checks |

### Proposed production structure

```text
assets/
  shared/{materials,vegetation,street-furniture,ui,audio}/
  districts/founders/{terrain,roads,buildings,props,missions}/
  districts/<district-id>/{...}/
  manifests/{world,districts,quests,locales}/
```

Asset import checks should fail on missing license/source, duplicate IDs, broken GLB
references, incorrect scale/axis, missing LOD, oversized texture, and invalid district
bounds. Store source model plus generated runtime variants. Record origin, license,
creator, version, dimensions, triangles, texture dimensions/formats, and usage restrictions.
All current generated city assets are project-original/CC0; vendored engine licenses remain
separate.

## 8. Expansion and loading rules

The Founders District remains the initial playable region. Future neighborhoods connect
through a short transition boundary: show destination and progress, preserve the current
district if loading fails, and allow retry or return. Preload only a small next-region
manifest and shared dependencies; load large geometry/textures by visible priority.

Use local IDs and saved plot state so new districts do not renumber existing plots.
Unloading removes district-owned objects/resources but retains the versioned save and
shared assets. Do not stream the entire future city into Redmi A1 memory.

## 9. World-design acceptance checklist

- A labeled map shows all 48 plot IDs, road corridors, crossings, perimeter, and gateways.
- Every required place has a specific playable interaction and a complete exit/return path.
- Each district manifest has bounds, routes, environment, asset/performance budget, load and
  unload rules, interaction points, and a compatible expansion seam.
- House/building scale, facade, entry, material, and navigation are consistent.
- Family-safe content, in-game-only shop economy, and no-placeholder-button rules are
  reviewed before implementation.
- Real performance numbers remain explicitly **NOT TESTED** until measured on the named
  physical device.
