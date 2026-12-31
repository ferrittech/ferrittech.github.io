# Handoff (31 Dec 2026, v19): homepage hero and navigation, awaiting approval
## Changed
- `hero.css`: new hero layout and type, two-column specs, "Commission a build" as a text link, frosted header.
- `hero.js`: one camera distance per canvas size, fitted to all yaw, the full tilt range and the entrance roll. No zoom while interacting. Rotation centre is now centred in the canvas.
- `index.html`: Gallery link, `id="gallery"` on the photo gallery, cache-busting on hero files.
- `app.js`: highlights Gallery when selected. `scripts/build_site.py`: Gallery link on project pages.
- Content below the hero and the workflow are unchanged.
## Checked (headless Chromium, software WebGL: 1440x900, 1024x700, 390x844, 320x640)
- No linework clipping in sampled drag positions; no sideways overflow; no page errors; Gallery link lands on the gallery.
- `node --check hero.js` passes. All 9 unit tests pass with the real dependencies.
## Not checked
- Real phones, Safari, Firefox, GPU smoothness; a full generator build against GitHub; the workflow run.
- Caption size 63.8 x 105.5 mm still needs confirming (v17 measured 65.5 x 106.9 mm with protrusions).
- Nothing committed, pushed or deployed.
