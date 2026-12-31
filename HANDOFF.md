# Handoff (31 Dec 2026, v20): homepage introduction, awaiting approval
## Changed since v19
- `index.html`: new introduction (`#intro`) between the hero and Projects; `hero.css` cache bumped.
- `hero.css`: introduction styles. Projects keeps its top alignment now that it no longer follows the hero directly.
- Hero, header, Projects content, Overview, gallery and footer are unchanged.
## Please check
- The copy is in your voice and drawn from claims already on the site. Confirm it reads as you, especially that you 3D print and build the parts yourself.
- The Overview section still follows Projects.
## Tested
- Headless Chromium at 1440x900, 390x844 and 320x640: no sideways overflow or page errors. All 9 unit tests pass (run before the last CSS spacing tweak; no Python changed).
- Not tried on real phones, Safari or Firefox. Nothing committed, pushed or deployed.
