# گزارش پذیرش فاز ۳ — وضعیت واقعی

**Repository:** `saied13641372/nova-dream-city-engine-benchmark`
**Branch:** `main`
**Commit before this report:** `60d4305d61033cf51fb7fdd07b32ce77adba3dc6`
**Engine approval status:** Part 1 recommendation remains non-final. The runtime currently exposes Babylon.js and PlayCanvas adapters; Wonderland is not an executable runtime without a legitimate editor-built package.

## Summary

This phase adds a dependency-free adaptive graphics core, three distinct profiles, bounded hysteresis, frame-sampling instrumentation, district manifests, and release-size metrics. It does not claim a complete production city or physical-device acceptance.

## Graphics profiles

| Profile | Visible settings | Automated status |
|---|---|---|
| Low | 512 shadow size, shadows disabled, no post-processing, pixel ratio 1, shorter LOD distance, reduced vegetation | Implemented; browser/Redmi A1 result absent |
| Balanced | 1024 shadow size, PCF-style support, neutral rendering, pixel ratio 1.5, moderate LOD and vegetation | Implemented; browser/Redmi A1 result absent |
| High | 2048 shadow size, antialias/bloom/post-processing enabled, pixel ratio 2, longer LOD and full vegetation | Implemented; browser/Redmi A1 result absent |

The adaptive manager changes profiles only after repeated stable frame windows. It records frame reasons and does not read device temperature. `navigator.deviceMemory` and `hardwareConcurrency` are hints only, not proof of device performance.

## Streaming and districts

Founders District has an active shared-GLB manifest. Garden, Learning, Nature and Mystery are declared as future planned districts with budgets and do not pretend to contain runtime assets.

The initial district loads only when the engine is started; the player position and save state remain in local state. Duplicate district loads are not yet independently verified as GPU-resource disposal.

## Requirement checklist

| Requirement | Given | Implemented | Independently verified | Remaining/blocked |
|---|---|---|---|---|
| Three graphics profiles | Yes | Yes | Automated unit only | Browser/device visual verification |
| Adaptive frame management | Yes | Yes | Automated hysteresis test | Real FPS and profile recovery |
| Temperature/thermal monitoring | Yes | No supported API | No | NOT TESTED; browser API unavailable |
| District manifests and budgets | Yes | Partial | Unit/district checks | Production assets and unload testing |
| LOD/HLOD/instancing/culling | Yes | Prototype only | No | Representative asset benchmarks |
| Redmi A1 acceptance | Yes | No | No | Physical phone required |
| Visible button/control acceptance | Yes | Partial | No browser test available | Complete physical/browser pass |
| Save/load/reward validation | Yes | Yes | Node tests | Browser refresh and corruption UI |
| Offline gameplay | Yes | Local data/UI | No | Service worker/cache not implemented |
| Security/license audit | Yes | Repository scan pending | No | Final scan and third-party URL check |
| APK/AAB | Prohibited unless separate approval | No | No | Blocked by explicit instruction |

## Actual automated evidence

- Node unit tests verify save/load, inventory, economy, construction, property, vehicle, animal, district and mission behavior.
- Node unit tests verify profile distinctions and adaptive hysteresis.
- JavaScript syntax checks verify module parsing.
- HTTP smoke checks verify the game, adapters and shared assets are served.
- `npm test` is the only automated gameplay suite currently available.

HTTP 200 and static asset delivery do not establish WebGL rendering.

## Physical-device and browser gaps

- Redmi A1: NOT TESTED.
- Chrome/Android version: NOT TESTED.
- Actual WebGL rendering: NOT TESTED.
- Touch/camera: NOT TESTED on device.
- FPS/p50/p95: NOT TESTED on device.
- Battery: NOT TESTED.
- Temperature: NOT TESTED.
- Memory: NOT AVAILABLE through a reliable supported web API.
- Asset network usage: NOT TESTED.

## APK and integration

No APK/AAB, Android packaging workflow, deployment, publication or repository integration was performed. Korosh Nova, Nora and Private Teacher remain untouched.
