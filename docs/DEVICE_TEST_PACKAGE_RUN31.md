# RUN-31 DEVICE TEST PACKAGE — Physical-device preparation (NOT a device test)

**Status: NOT TESTED ON DEVICE.** Nothing in this document is a measurement.
This package only *prepares* a real-device session. A remote headless browser is **not** a
Redmi A1 test, and none has been performed.

**Target reference device:** Xiaomi Redmi A1 (Android Go, 2 GB RAM, MediaTek Helio A22,
PowerVR GE8320, 720p, Android 12 Go). Any low-end Android phone is acceptable for a
first pass; results must be labeled with the actual model.

---

## 1. What the package contains

| Path | Purpose |
|---|---|
| `engines/babylon/run31.html`, `run31.js`, `vendor/` | Babylon.js RUN-31 page and vendored runtime |
| `engines/playcanvas/run31.html`, `run31.js`, `vendor/` | PlayCanvas RUN-31 page and vendored runtime |
| `shared-assets/scene.json`, `models/dream-city.glb` | The single shared scene specification and unchanged GLB used by both engines |
| `LICENSE` | Project MIT license and generated-asset CC0 notice |
| `SHA256SUMS.txt` | Checksums of all files in the extracted test package |

RUN-35's `NOVA_DREAM_CITY_RUN35_ANDROID_TEST.zip` contains only these runtime files, their
project/engine license files, and the checksum manifest. There is no build step, bundler, or
runtime CDN. The phone-only setup is in [`REDMI_A1_GUIDE_FA.md`](./REDMI_A1_GUIDE_FA.md);
use the Persian [results template](./REDMI_A1_RESULTS_TEMPLATE_FA.md) to record actual
observations.

## 2. Running locally on the Android phone

Download and extract the RUN-35 ZIP on the phone, install Termux, and use its local Python
server as described in the Persian guide. No computer, LAN address, or deployment is needed.
The exact URLs are `http://127.0.0.1:8931/engines/babylon/run31.html` and
`http://127.0.0.1:8931/engines/playcanvas/run31.html`. A server response or HTTP 200 does
not demonstrate that WebGL rendered the scene; visually verify the city and camera movement.

## 3. Redmi A1 test checklist (phone-only)

For each engine, use the Persian [results template](./REDMI_A1_RESULTS_TEMPLATE_FA.md) and
record only observations from the actual phone. Check visible rendering and camera movement,
then touch controls, profiles, FPS/frame stability, load time, memory only if exposed, battery
and heat, visual defects, freezes, and recovery. Repeat comparable runs under similar
conditions and save screenshots using the phone. A computer console, `chrome://inspect`, or
unavailable memory/temperature values are not prerequisites; do not estimate missing data.

## 4. Reporting rules (unchanged, mandatory)

- Until a user-run device session with the above evidence exists, **every physical-device
  cell stays `NOT TESTED ON DEVICE`**.
- Headless/SwiftShader numbers must never be relabeled as device results.
- The 30 FPS Low-profile target on Redmi A1 is a **target**, not an achievement, until the
  checklist rows above are filled with real observations.

## 5. What "Verified" will mean for a device row

A row may be marked Verified only when: (a) the session was run on the physical device,
(b) the evidence files above exist in the repository, (c) the engine page state
(profile, FPS, switches) is visible in the evidence, and (d) browser/OS/device facts are recorded.
