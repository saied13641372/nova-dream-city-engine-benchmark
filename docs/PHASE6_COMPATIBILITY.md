# PHASE 6 — DEVICE AND BROWSER COMPATIBILITY

## Actually tested in this benchmark

| Test | Result |
|---|---|
| Desktop headless Chromium 143 + SwiftShader (WebGL2) | **PASS** for Babylon.js and PlayCanvas: both load the shared GLB, render, animate, and expose UI controls (verified with screenshots and automated runs) |
| WebGL2 availability detection | Implemented in both engines at startup |
| WebGPU availability detection | `navigator.gpu` detection implemented; **WebGPU rendering was not measured** — per the task, WebGPU is only used when genuinely supported and never assumed on low-end devices |
| Touch controls | Implemented (pointer events, pinch zoom via OrbitCamera wheel/pinch in Babylon, custom pointer orbit in PlayCanvas, on-screen walk buttons). Pointer-event code paths run in the automated tests; physical touch hardware was NOT available |
| Browser resizing | `engine.resize()` / `app.resizeCanvas()` wired to window resize |
| Low-memory behavior | Not stress-tested in this environment |
| Recovery after tab backgrounding | Not testable in headless automation; engines handle `visibilitychange` by design (Babylon/PlayCanvas pause rAF when hidden) |

## NOT tested (honest declaration)

| Item | Status |
|---|---|
| **Redmi A1** (Android Go, target low-end device) | **NOT TESTED** — no physical device access. No compatibility claim is made for it. Priority recommendation stands: target **WebGL2 first**; WebGPU only when genuinely detected |
| Android mobile browser (Chrome/Samsung Internet/Firefox on real hardware) | NOT TESTED |
| iOS Safari | NOT TESTED |
| WebGPU rendering path on any device | NOT TESTED |

## WebGL2-first policy (implemented)

Both engine apps initialize the WebGL2 backend first. WebGPU is detected at runtime
(`navigator.gpu`) and reported through `window.__bench`, but never activated without real
support. This matches the target device class: browsers on Android Go devices reliably
support WebGL2, while WebGPU availability must be verified per device.

## PlayCanvas SwiftShader finding (engine-level, documented as evidence)

PlayCanvas 2.24.3 fails to present its multisampled default framebuffer under
headless Chromium + SwiftShader (`glBlitFramebuffer: Invalid operation on multisampled
framebuffer`, reproduced with a bare camera clear — repro pages kept in
`engines/playcanvas/debug_*.html`). Supplying a custom non-multisampled WebGL2 context
(`{alpha:false, antialias:false, preserveDrawingBuffer:true}` passed via the `gl` option)
fixed presentation and full rendering then worked. This is an engine presentation-path
issue specific to software rasterizers; it does not indicate a problem on real GPUs, but
it IS a real environment-compatibility data point and is included in the final report.
