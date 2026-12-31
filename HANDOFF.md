# Handoff (31 Dec 2026, v22): project layout, awaiting approval

## Changed since v21
- One project component for homepage Projects and Project Guides (top nav).
- Shell featured across the top; clickwheels and brackets side by side below.
- Support panel right of the projects from 1024px; below them on narrower screens. Replaces the strip.
- Header: top margin equals side margins (also removes the doubled inset on the homepage).
- Only `index.html` and `hero.css` changed (cache `v=22`).

## Tested
- Source folder in Chromium at 1440, 1024, 768, 390 and 320px, both views: no sideways overflow or page errors.

## Not tested
- Unit tests did not run: `bleach==6.2.0` could not be installed here (no network).
- Generator build with real repositories: clickwheel/bracket drawings and descriptions were absent in previews.
- Hover/focus visuals, Safari, Firefox, real phones.

## Notes
- The source folder shows a fourth "adapter" placeholder tile (existing fallback).
- Panel wording is new; please check it.
- Nothing committed, pushed or deployed.
