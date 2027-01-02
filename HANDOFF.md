# Handoff (2 Jan 2027, v50), awaiting approval
- Soft full-width shade behind content sections. Intro is one paragraph about the brand. Footer without boxes.
- Headless Chromium only.

# Handoff (2 Jan 2027, v49), awaiting approval
- Failed model: still drawing matches live size, with a refresh message. Opening text fills the screen height.
- Headless Chromium only.

# Handoff (2 Jan 2027, v48), awaiting approval
- Intro and opening sections have no tiles. Opening is pinned, scroll-driven (x1.3). Needs assets/open.svg: drawn exploded, groups faceplate, screws, backplate.
- Tested with a dummy SVG, headless Chromium only.

# Handoff (2 Jan 2027, v47), awaiting approval
- Chip in renamed Back the project. Intro rewritten. "Why I made it" replaced by #open: three steps plus an empty .open-stage; --p on .opening is scroll progress for the future side-view illustration.
- Headless Chromium only.

# Handoff (2 Jan 2027, v46), awaiting approval
- Support renamed Chip in. Footer is two panels, nav row removed. Note with Read more popup under both project lists.
- Headless Chromium only.

# Handoff (2 Jan 2027, v45), awaiting approval
- Darker tiles and header. Arrow keys eased per frame. Footer restyled on a full black bar.
- Headless Chromium only.

# Handoff (2 Jan 2027, v44), awaiting approval
- Backplate drags only from the linework. Project tiles (home, Projects view) and project pages use the home surfaces and background; taller tiles with hover.
- Headless Chromium only.

# Handoff (2 Jan 2027, v43), awaiting approval
- Header contents back to normal. Hero text and drawing inset from the panel edges. Width unchanged.
- Headless Chromium only.

# Handoff (2 Jan 2027, v42), awaiting approval
- Fluid width (side margin 4.5vw, cap 2200px). Header full width again, even border, contents inset past the page edge. Header and intro placeholders match the hero ones.
- Headless Chromium only.

# Handoff (2 Jan 2027, v41), awaiting approval
- Max width 1600px. Placeholders on header, hero text, buttons, drawing and intro, dissolving top to bottom. Specs tighter, more space between blocks. Text no longer waits past 2.5 s for the model. hero.css v36, hero.js v36.
- Headless Chromium only.

# Handoff (1 Jan 2027, v40), awaiting approval
- Roll back to 90% of the original. Full-area skeleton restored, dissolving as the sweep starts. Content inset further from the header edges; more line and block spacing. hero.css v35, hero.js v35.
- Headless Chromium only.

# Handoff (1 Jan 2027, v39), awaiting approval
- Entrance redone: no skeleton, no hold. Fades in (0.5 s) already sweeping; settles in about 2 s. Tune ROLL, TURN, FAR, RATE in hero.js.
- Hero and panels align with the header logo on desktop. Larger type, more spacing. hero.css v34, hero.js v34.
- Headless Chromium only.

# Handoff (1 Jan 2027, v38), awaiting approval
- Roll starts edge-on (about 74 degrees), 2 s. Hero text fades in with the drawing, or after 1.2 s if the model is slow.
- One text column width, specs as five aligned rows with no rules, face size spec removed. hero.css v33, hero.js v33.
- Headless Chromium only.

# Handoff (1 Jan 2027, v37), awaiting approval
- Hero loading: skeleton is now the backplate's outline (regenerate it if the model, home pose or K0 changes). 0.7 s crossfade, then a 30 degree settle (0.55 s hold, 1.8 s). Scroll rotation waits for the fade. Shimmer no longer jumps. hero.css v32, hero.js v32.
- Checked in headless Chromium only, not on real phones, Safari or Firefox.

# Handoff (1 Jan 2027, v35), awaiting approval
# Handoff (1 Jan 2027, v36), awaiting approval
- Load stability: body.home, --h and view set before first paint; scripts deferred; fonts preloaded; image sizes reserved; no second scroll reset after load.
- Hero text shows at once; only the drawing has a placeholder. Roll entrance kept. Per-frame style write removed. hero.css v31, hero.js v31, app.js v29, style.css v28.
- Not tested on real phones, Safari, Firefox or a live build. Project cover images still have no reserved size.

- Hero: plain cross-fade, specs between description and buttons, larger backplate. hero.css v30.

# Handoff (1 Jan 2027, v34), awaiting approval
- Home: 12 column hero grid, next section shows below, footnote folded into lead and specs, skeletons wipe into content, more blue, sharp grain. hero.css v29, app.js v28.

# Handoff (1 Jan 2027, v33), awaiting approval
- Hero: large block skeletons (title, description, three buttons, specs, drawing). Background darker, blue weaker. hero.css v28, app.js v27.

# Handoff (1 Jan 2027, v32), awaiting approval
- Hero: skeletons while loading, text and backplate share one 1.4 s ramp, scrolling back no longer replays the entrance. hero.js v30, hero.css v27.

# Handoff (1 Jan 2027, v31), awaiting approval
- Hero: 1.4 s speed-ramped entrance, no hold. Text fades in straight away; model preloaded and hero scripts moved ahead of the CDN scripts. hero.js v29, hero.css v26.

# Handoff (1 Jan 2027, v30), awaiting approval
- Hero: entrance uses the drag-release spring. Hover grow 3%, only over the model. hero.js v28.

# Handoff (1 Jan 2027, v29), awaiting approval
- Hero entrance: starts turned onto its back, rolls the short way into the idle pose, 1.6 s, quintic ease. Mouse hover grows the model 6%. hero.js v27.

# Handoff (1 Jan 2027, v28)
- Removed trimming note from commissions, renamed footer commissions link, added link preview image.

# Handoff (1 Jan 2027, v27), awaiting approval
- One equal-size project grid on home and Projects page, on a solid band. Footer columns each have their own background.
- Commissions cut to short text and photos. Put box photos in assets/boxes/ and they appear there.

# Handoff (1 Jan 2027, v26), awaiting approval
- Hero: full 360 degree turn on load and return; turns and rolls with scroll; slower eased glide; row hover motion.
- Reduced motion turns the new movement off. Not tested on a real phone.

# Handoff (1 Jan 2027, v25), awaiting approval
- Projects: compact full-width rows (no tiles) on library and home. Home library link removed.
- Footer: three plain columns. Commissions: heading left, plain lists right. Removed old row sizing from hero.css.

# Handoff (1 Jan 2027, v24), awaiting approval
- New disc logo (assets/ft-disc.svg), header inset equal on top and sides, "Project Guides" renamed "Projects".
- Library, intro: tiles on the left, text on the right (desktop). Home Projects links to the library.
- Fixed: .home styles also hit body, double-insetting the page.

# Handoff (1 Jan 2027, v23): footer redesign, awaiting approval
- Footer is now tiles in the site style: intro, four contact tiles, teal support block. Logo removed, support text always shown (dropdown and short intro line gone).
- Changed `index.html`, `style.css`; style cache version bumped to 23.
- 9 of 9 tests pass. Home footer checked at 1440, 390 and 320 px. Not checked on a real phone. Nothing pushed.

# Handoff (31 Dec 2026, v22): footer, contact/support and commissions, awaiting approval
## Changed since v21
- Contact, support and footer are now one black, full-width footer (`index.html`, `style.css`). It shows on every homepage view.
- New page `commissions/index.html`. Linked from the footer, contact area and hero "Commission a build" button.
- Hero: that button now matches "Get the files". All three buttons have 3 px less side padding so they stay on one row at 1440 px.
- `scripts/build_site.py`: project pages get the black footer strip; sitemap includes `/commissions/`. Test count updated to match; `sitemap.xml` updated.
## Please check
- v21 had no text about labour, component costs and shipping, so that wording is new.
- Process steps on the commissions page are a draft. No prices, timelines, deposits or warranty are stated.
- Link label is spelled "More about personalised commissions".
## Tested
- Home, commissions and one project page at 1440x900, 390x844 and 320x640, using a fixture build. No page errors. The project page has 1 px sideways overflow at 320 px, also present in v21.
- 8 of 9 unit tests pass. The sanitiser test could not be run properly: `bleach` is not installed here and a stand-in was used. Sanitiser code is unchanged.
- No live repository build, real phone, Safari or Firefox test.
- Nothing committed, pushed or deployed.
