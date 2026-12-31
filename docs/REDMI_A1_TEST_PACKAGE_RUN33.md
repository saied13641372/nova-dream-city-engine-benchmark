# RUN-33 REDMI A1 TEST PACKAGE — Phone-First

> **RUN-34 note:** Use the dependency-free Node server `scripts/serve_static.js` (no Python or Playwright). If no cloud preview URL is available, run it on the phone via Termux or use a local server app as a fallback. See `docs/REDMI_A1_GUIDE_FA.md` for a short Persian guide.

**Status: NOT TESTED ON DEVICE.** This package prepares a test; it is not evidence.
**Target:** Xiaomi Redmi A1 (Android Go, 2 GB RAM, Helio A22, PowerVR GE8320, 720p, Android 12 Go). Any low-end Android phone is acceptable for a first pass, but record the actual model.
**No APK/AAB, no Expo EAS Build, no deployment/publication, no public tunnel.**

---

## 1. Why a local server is needed

The benchmark pages use `fetch()` and a GLB file. Opening the HTML directly from a phone file manager (`file://`) often blocks those requests. A lightweight local HTTP server is the simplest phone-only route. If you later have a computer, the same pages can be served from that computer on the same Wi-Fi.

Limitations to accept:

- The server app may bind only `localhost` or only the LAN; the URL must match what the app shows.
- Android may kill the server or browser in the background; keep both alive during a run.
- Browser caching can hide a fresh load; clear cache or use a fresh tab when required.
- There is no desktop DevTools remote debugging on the phone. Use the on-page diagnostics and screen recording.
- Timing is affected by phone state, battery saver, background apps, and thermal state.
- Memory may be unavailable in the browser; never estimate it.
- A phone-only local server is not a production deployment and must not be uploaded/publicized.

---

## 2. Phone-only setup (sequential)

1. **Prepare the phone**
   - Charge above 50%.
   - Turn on Wi-Fi.
   - Close unused apps.
   - Set brightness to a fixed level.
   - If available, disable battery optimization for the browser and the local server app.
   - Use the same browser (prefer Chrome) and a normal (non-private) tab for consistency.
   - Note the date/time and phone state.

2. **Get the repository files**
   - Open the GitHub repository page in the phone browser.
   - Tap **Code → Download ZIP**.
   - Save the ZIP to Downloads.
   - Extract it with a file manager that supports ZIP. You need the folder containing `engines/`, `shared-assets/`, and `scripts/`.
   - Do not upload the ZIP or any extracted files to a public service.

3. **Start a local server**
   - Recommended: use the included Node server from the repository root:
     ```bash
     node scripts/serve_static.js 8000
     ```
     It serves the existing files without modifying them, supports the Babylon/PlayCanvas paths and asset MIME types, and blocks dotfiles/`node_modules`/traversal. Stop with `Ctrl+C`.
   - On a phone, this can be run with Termux + Node, or you can use a lightweight local static-file app if you prefer (see `docs/REDMI_A1_GUIDE_FA.md`).
   - If you use a server app, choose the extracted **repository root** as the folder to serve, and start it on a port such as `8000` or `8931`.
   - Allow localhost/network permissions if prompted.
   - Note the URL shown by the app. It may be:
     - `http://127.0.0.1:8000/...` or `http://localhost:8000/...` (phone-local), or
     - `http://<phone-lan-ip>:8000/...` (LAN).
   - If the app shows a LAN IP, use that URL on the phone. If it shows `127.0.0.1`/`localhost`, use that.
   - If the port is in use, choose another port and use it consistently.

4. **Verify the server**
   - Open the root URL, e.g. `http://127.0.0.1:8000/`.
   - You should see a directory listing or repository files. If not, fix the folder/port/path before testing.
   - Do not proceed if the server is offline or the root does not load.

5. **Open Babylon.js**
   - Open:
     `http://127.0.0.1:8000/engines/babylon/run31.html`
     (replace `8000` with your chosen port, and use the URL prefix your server showed).
   - Wait until the scene is visible and the controls/diagnostics respond.
   - If the page says `FAILED`, check: correct server folder, correct port, `shared-assets/scene.json` and `shared-assets/models/dream-city.glb` present, server still running, and cache cleared. Record the exact error text if it cannot be fixed.

6. **Open PlayCanvas**
   - Open:
     `http://127.0.0.1:8000/engines/playcanvas/run31.html`
   - Wait for the scene and controls. Use the same checks as Babylon if it fails.

7. **Stop the server when finished.** Do not leave a public/port-forwarded server running.

**Fallback if no phone server app or Termux/Node path is available:** stop and record `BLOCKED — no local server path`. Do not use a public upload/host as a substitute without explicit approval. If a computer is later available, serve the repository from that computer on the same Wi-Fi and use its LAN IP.

---

## 3. Consistent test procedure

Use the same phone state, browser, server, and starting profile order for Babylon and PlayCanvas. Do not change brightness, background apps, or battery-saving settings between engines.

### Before each engine

- Reload the page once to clear stale state.
- Note the starting profile (Low/Balanced/High), server URL/port, time, and phone state.
- Take a screenshot of the diagnostics panel before starting.

### Per profile (Low, then Balanced, then High)

1. Select the profile. Wait 10 seconds for settling.
2. Record the diagnostics panel values (see §4).
3. **Warm-up pass:** 60 seconds of free use: orbit, walk, drive, tap a building and the vehicle. Do not record this pass.
4. **Recorded passes:** repeat 3 times for a full test, or 1 time for a minimum test. Each pass: 60 seconds of free use with the same actions.
5. At the end of each recorded pass, screenshot the diagnostics panel and note any freeze/crash/reload.

### Auto mode

- Return to Balanced, press **Auto**, and run for 5 minutes (minimum 2 minutes).
- Record every profile switch banner/time/reason, the final profile, and whether the setting oscillated.
- If no switch occurs, record “no switch” rather than assuming a switch happened.

### Interaction and modes

- Orbit/pinch, walk (WASD/on-screen controls), drive (drag throttle/steer), tap a building and the vehicle.
- Record whether selection labels appear, whether the car stays on the road, and any responsiveness problems.

### Memory/heat/battery and recovery

- After profile tests, open 5 other apps, return to the page, and note whether the scene recovers.
- Leave the page running for 10–15 minutes; note warmth/hot, battery drop, and any reload.
- After loading, enable airplane mode and note whether the scene continues. If the server runs on the phone, airplane mode may not affect `localhost`; if the server runs on a computer, airplane mode will break LAN access. Record the server location and interpret the result accordingly. Then restore network.
- Use the system back gesture to leave and reopen the page; note reload/errors.

### Minimum vs. full test

- **Minimum:** 1 recorded pass per profile + Auto 2 min + interaction checks.
- **Full:** 3 recorded passes per profile + Auto 5 min + memory/heat/battery/recovery checks.

Do not claim a pass if the page crashed, failed to load, or the server stopped.

---

## 4. What to collect

Use the on-page diagnostics panel. RUN-33 added p95 frame time, long-frame count, and asset-import load time to the panel.

- **FPS / frame time:** FPS, median frame ms, p95 frame ms, long frames >50 ms.
- **Loading:** the page shows asset-import `load` ms (not full navigation). For time-to-interactive, use a stopwatch or screen recording from tapping the URL until the scene and controls respond.
- **Memory:** heap MB if the page shows a value. If it says `unavailable`, write `unavailable`; do not estimate.
- **Rendering:** draw calls, triangles, meshes, LOD proxies armed/active, profile, switch count.
- **Input:** page-internal latency if shown, plus your qualitative touch/responsiveness notes. This is not end-to-end device latency.
- **Stability:** freezes, crashes, tab reloads, console/visible errors, failed interactions.
- **Thermal/battery:** warmth/hot, battery percentage drop, recovery after app switching.
- **Screenshots:** diagnostics at start/end of each pass; each Auto switch banner; any failure/blank screen. Name files consistently, e.g. `babylon_low_p1.png`, `playcanvas_high_p3.png`. Keep them on the phone/notes; do not commit personal device photos to the repository unless explicitly approved.

The page’s `load` value is asset-import time only. It is not the same as cold page navigation, warm reload, or re-enter time. Those harness measurements are separate and headless-only.

---

## 5. Results recording

Use `docs/REDMI_A1_RESULTS_TEMPLATE_RUN33.md`. Fill in only what actually happened. Use `NOT TESTED`, `UNAVAILABLE`, or `BLOCKED` rather than guesses.

Minimum record per engine/profile:

- Engine, profile, pass number, start/end time.
- Time to interactive.
- FPS, median/p95 frame ms, long frames.
- Draw calls, triangles, meshes, LOD active.
- Heap MB or `unavailable`.
- Switches and reasons.
- Selection/drive/walk results.
- Crashes/freeze/reload.
- Notes and screenshot filenames.

---

## 6. Wonderland procedure (only if a valid runnable build exists)

- Do not run Wonderland until the editor has produced a real runtime bundle and a browser entry page.
- If a valid build is provided, serve it with the same local-server method and run the same profile/auto/interaction/recovery checks.
- Record whether it is headless or physical device, and use the same template.
- If no build exists, write `BLOCKED — no runnable Wonderland runtime/page` and do not invent results.
- The existing repository has no Wonderland runtime/page or harness entry.

---

## 7. Explicit non-claims

- The Redmi A1 has **not** been tested.
- No 30 FPS Low-profile achievement is claimed.
- No physical-device memory/latency/thermal/battery result is claimed.
- No Wonderland result is claimed.
- No APK/AAB/EAS build or deployment is created.