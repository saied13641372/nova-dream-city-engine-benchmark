# RUN-37 — Remaining work and blockers

RUN-37 delivers a tested local gameplay model and unverified renderer source. It does not
meet a claim of complete/production gameplay. Highest-priority remaining work:

## Runtime and target-device verification

- Install a supported browser test runtime and execute Babylon.js and PlayCanvas
  startup/render, visual interaction, camera, construction and cleanup checks.
- Test their generated district side by side against the shared requirements. No visual
  parity or scene stability claim is currently verified.
- Run service-worker first-load/offline/reload/cache-upgrade tests.
- Android requires separate authorization before any package build. Before that, compile
  and test the existing source shell in an emulator, verify asset staging and bridge,
  back/pause/resume/network recovery, then get a separate explicit authorization for the
  standalone APK test package.
- Test the standalone authorized build on the physical Redmi A1. FPS, memory, battery,
  thermal behavior, touch latency and crashes are all **NOT TESTED**.

## Missing or partial gameplay

- Only the Founders District has geometry. Garden, Learning, Nature and Mystery manifests
  are still planned/unavailable; the five-landmark reward unlocks an outfit, not a new
  district.
- School lessons, library learning activities, park activities, achievement-hall exhibits
  and special district missions need real location-specific gameplay.
- Road/path/infrastructure placement and construction materials are not implemented.
- Construction projects have timed state and simple preview/frame models, not animated
  machinery, worker behavior or verified renderer progress.
- House interior furnishing is limited to local placement state and simple geometry.
  Furniture rotations, richer interior layouts, decoration/garden placement and complete
  character customization/clothing are absent.
- Movement is camera-target movement, not a complete third-person character controller.
  Renderer collision, door traversal, animations, vehicle following, wheel animation and
  physics are not verified. Vehicles have simple bounded local kinematics only.
- Pets use a simple deterministic low-frequency wander, not a full habitat/animal AI.
- Adaptive graphics thresholds are source-level prototypes; no graphics profiles were
  measured on weak hardware.

## Online/offline trust boundary

- There is no backend, identity, trusted currency ledger, authoritative shop, server
  receipt or transaction reconciliation. Local entries are not final server transactions.
- `pendingTransactions` stores idempotency-key references, but no synchronization,
  retry/backoff, conflict resolution or server response processing exists.
- A user can modify local browser state. No real-money purchases, ads or paid services
  are implemented.
- Offline persistence and caching have unit/source tests only; not a real offline browser
  session.

## Engine and Android restrictions

- Wonderland Engine 1.6.1 is unavailable for rendering until a legitimate Editor export is
  supplied. Do not bypass authentication or licensing.
- `android-shell/` is source-only. Gradle/Kotlin compilation, WebView asset staging and
  native bridge/lifecycle behavior have not been verified.
- No APK/AAB, Android packaging, EAS, deployment, publication, paid service, integration
  into another project or production engine selection is authorized or performed.

## Specification availability

The full referenced master specification document is not present in the repository.
RUN-36 audited against the game requirements supplied in the user request and available
repository evidence; this RUN-37 report does not claim a line-by-line comparison against
an absent external document.
