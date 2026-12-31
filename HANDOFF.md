# Handoff (31 Dec 2026, v21): homepage project menu, awaiting approval
## Changed since v20
- `hero.css`: project menu layout (featured shell full width, other two side by side), larger drawings, tile padding and type, hover and keyboard-focus effects, reduced-motion handling. Scoped to `#projects`.
- `index.html`: small support tile under the project tiles, linking to Support; cache bump.
- NE/Top discovery, project links, generator, workflow, hero, header and introduction are unchanged.
## Tested
- Generator build from copies of the three public repositories (31 Dec), at 1440x900, 390x844 and 320x640: the V5.2, clickwheel and bracket NE drawings appear; no sideways overflow or page errors. All 9 unit tests pass.
## Notes
- Preview descriptions were placeholders. The real build uses each repository's own description, so check line lengths on the first deploy.
- Opening the source folder without running the generator still shows "Linework coming soon" for clickwheels and brackets: that fallback looks for `images/linework.png`.
- Hover and focus states were not visually reviewed. No real phone, Safari or Firefox test.
- Nothing committed, pushed or deployed.
