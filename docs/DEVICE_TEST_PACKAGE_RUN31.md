# RUN-31 DEVICE TEST PACKAGE — Physical-device preparation (NOT a device test)

> **RUN-33 note:** this historical document remains accurate that no device test was performed.
> For phone-first, Android-only instructions and a corrected local-server procedure, use
> `docs/REDMI_A1_TEST_PACKAGE_RUN33.md` and `docs/REDMI_A1_RESULTS_TEMPLATE_RUN33.md`.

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
| `engines/babylon/run31.html` + `run31.js` | Babylon.js RUN-31 page (Low/Balanced/High profiles, diagnostics panel, adaptive auto, drive mode) |
| `engines/playcanvas/run31.html` + `run31.js` | PlayCanvas RUN-31 page (same feature set, engine-equivalent implementation) |
| `shared-assets/` | The one shared scene (unchanged GLB + scene.json v1.1.0) — identical bytes for both engines |
| `scripts/serve.sh` | Local development server (used by `scripts/run_tests.js` on port 8931; not by the RUN-31 harness, which uses its own server on 8941) |

No build step, no bundler, no CDN — every page is plain HTML/JS served from this repository,
so the phone loads exactly the code that was benchmarked.

## 2. Serving the preview to a phone on the same Wi-Fi (no deployment)

The pages are served from a development machine; nothing is published to the internet.

1. On the computer that has this repository checked out, run:
   ```bash
   scripts/serve.sh 8931
   ```
   (or `python3 -m http.server 8931 --bind 0.0.0.0` from the repository root)

   **LAN note:** `scripts/serve.sh` binds to `127.0.0.1`, so a phone on the same Wi-Fi cannot reach it via the computer’s LAN IP. Use the alternative `--bind 0.0.0.0` command for LAN access, or use the RUN-33 phone-first package. For local-only testing, `127.0.0.1` is correct.
2. Find the computer's LAN IP (`ip addr` / `ipconfig`), e.g. `192.168.1.23`.
3. On the Redmi A1, connect to the **same Wi-Fi network**, open Chrome, go to:
   - `http://192.168.1.23:8931/engines/babylon/run31.html`
   - `http://192.168.1.23:8931/engines/playcanvas/run31.html`
4. Keep the computer's firewall from blocking port 8931. If the phone cannot reach the
   page, record the exact failure (address bar error text) — do not work around it with a
   public tunnel unless the user explicitly approves one; a public URL is a deployment.

**Environment limitation (recorded honestly):** the Z.ai sandbox has no exposed LAN
address reachable from a phone, so the serving step must be run by the user on their own
machine (clone of this repository). The package is prepared for that; the actual serving
and device session belong to the user's environment.

## 3. Redmi A1 test checklist (fill in only what actually happens)

Record for **every** run: device model, Android version, browser + version, viewport
(`window.innerWidth×innerHeight`, `devicePixelRatio`), selected graphics profile, test date.

### Per engine (Babylon, then PlayCanvas — same order, same actions)

| # | Step | What to record |
|---|---|---|
| 1 | First load (clear cache first) | time until you can rotate the camera; console via `chrome://inspect` or note visible errors |
| 2 | Reload | same |
| 3 | Camera drag / pinch | smoothness, any stalls, touch responsiveness feel |
| 4 | Tap a building and the vehicle | selection label appears? |
| 5 | Walk mode + on-screen button | does movement work with one thumb? |
| 6 | Drive mode drag | does the vehicle respond and stay on the road? |
| 7 | Switch Low → Balanced → High | does the diagnostics panel update? visual changes visible? |
| 8 | Auto mode (press Auto) 5 min | note any profile-switch banner text exactly |
| 9 | Scene stability 5 min | FPS estimate from the panel, any freeze/crash/tab reload by Android |
| 10 | Memory pressure | open 5 other apps, return — scene recovers? |
| 11 | Battery / heat after ~15 min | warm/hot? battery drop %? |
| 12 | Network interruption | enable airplane mode mid-session (cached) — does the scene keep running? |
| 13 | Leave & re-enter (back out, reopen) | reload works? console errors? |
| 14 | Repeat steps 1 and 9 three times | numbers per repetition |

### Evidence to capture per run

- Screen recording or photo of the diagnostics panel (it shows profile, FPS, frame p50/p95,
  draw calls, triangles, LOD proxies active, heap when available, switch count).
- Screenshot of `chrome://version` (browser/OS facts).
- Notes file per engine: `device-notes/babylon_redmi_a1.md`, `device-notes/playcanvas_redmi_a1.md`.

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
