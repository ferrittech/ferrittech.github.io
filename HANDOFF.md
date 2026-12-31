# Handoff (31 Dec 2026, v18)
## Changed since v17 (only `hero.js` and this file)
- Entrance is now a roll about the backplate's own long axis (model Z through its fixed centre), replacing the pitch. `ROLL=.6` rad, `DUR=1.6` s. It starts with the front and the near long edge raised. To reverse the direction, make `ROLL` negative (then recheck framing).
- Render buffer and ResizeObserver now use the canvas size, not the figure: fixes the 28 px squash on narrow screens.

## Tested (headless Chromium, software WebGL, 1440x900 and 390x844)
- Entrance frames viewed; no clipping in sampled entrance and idle frames; idle moves.
- Desktop resting frame is pixel-bound identical to v17. On mobile it is slightly larger and no longer squashed.
- Mouse drag and emulated horizontal touch drag return to rest after release (reduced motion on). Home replay via hash navigation restarts the entrance. `node --check hero.js` passes.
- Actions versions checked online: checkout v7, setup-python v6, upload-pages-artifact v5, deploy-pages v5 are current majors on Node 24; `include-hidden-files: true` is right for `.nojekyll`. Workflow unchanged.
- Unit tests: `bleach` could not be installed (no network). With a non-sanitising stand-in, 8 of 9 passed; the failure is the sanitiser assertion the stand-in cannot satisfy. Python files are unchanged and v17 reported 9 passing; CI runs the real `bleach`.

## Not tested / remaining
- No real phone, Safari, Firefox or GPU; smoothness not judged in real time.
- Workflow has not been run on GitHub with these versions; check the first run.
- Touch: the canvas has `touch-action:pan-y`, so vertical swipes scroll the page and only horizontal drags orbit (existing behaviour, left as is).
- Repositories (web view, may be cached): the Shell repo (copy of 25 Dec) and the Clickwheels repo show no `images/` folder, so no NE/Top SVGs or V5.1/V5.2 drawings to discover there. The Brackets repo's file list was not seen. Real discovery and the version selector remain untested on live data.
- Caption "63.8 x 105.5 mm": STEP file not attached this time, so not re-measured. v17 measured a bounding box of 65.5 x 106.9 mm including protrusions. Confirm with calipers or CAD whether 63.8 x 105.5 is the body without protrusions.
- Nothing committed, pushed or deployed.
