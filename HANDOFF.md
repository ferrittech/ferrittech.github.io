# Handoff (31 Dec 2026)
## Changed
- `scripts/step_to_model.py`: takes the STEP path as an argument; new axis mapping for V5.2; also writes the fallback SVG.
  Rebuild: `python scripts/step_to_model.py "V5_2_-_DISPLAY.step"` (needs cadquery-ocp, numpy).
- `assets/shell-model.json`, `assets/shell-linework.svg`: regenerated.
- `hero.js`: entrance is a pure pitch about the fixed centre (no roll, sweep or bounce), 1.4 s; idle sway 0.11 -> 0.16 rad; centre offset refitted.
- `.github/workflows/pages.yml`: checkout v7, setup-python v6, upload-pages-artifact v5 (nested upload-artifact is Node 24), deploy-pages v5; `include-hidden-files: true` keeps `.nojekyll`.
- Project drawing discovery and the V5.1/V5.2 selector code are untouched.

## Tested
- Unit/end-to-end tests: Ran 9 tests, all passed.
- Headless Chromium (software WebGL): desktop entrance, rest, keyboard rotation extremes (no clipping), 390 px mobile, reduced motion static. `node --check hero.js`.

## Not tested / remaining
- New Actions versions have not run on GitHub; check the first run for warnings.
- No real phone, Safari/Firefox, GPU, or mouse/touch dragging; idle smoothness and the eased return not judged by eye; Home replay only via `heroReplay()`, not by navigating.
- Live project repositories, NE/Top drawings and the V5.1/V5.2 selector not checked against GitHub (local fixtures only).
- SVG drawings you mentioned were not supplied.
- Check the caption's 63.8 x 105.5 mm (unchanged). The STEP bounding box, including protrusions, is 65.5 x 106.9 mm.
- Existing, left as is: on narrow screens the canvas is about 28 px shorter than its drawing buffer (slight vertical squash).
- Nothing committed, pushed or deployed.
