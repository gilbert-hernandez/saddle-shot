# Tasks

Groups 1–5 don't need any delivered art and are built and tested with placeholders. Group 6 repeats once per Art ticket as its files arrive. Group 7 runs after all of them are in.

## 1. Art check and release gate

- [x] 1.1 New pure `src/assets/artCheck.js`: `pngSize(bytes)` (PNG signature, IHDR width and height; `null` for anything else) and `checkArt(manifest, files)` returning `{byTicket, problems}` as in design decision 1. New `tests/artCheck.test.js`: parser on hand-built bytes (valid, wrong signature, truncated); a wrong-size strip (96×48 for a 4×32×48 entry) reports `expected 128×48`; a misspelled file is `unknown file`; missing files alone give no problems; and the real `src/assets/img/` folder has no problems. Verify with `npm test`.
- [x] 1.2 `scripts/art.js` and `"art": "node scripts/art.js"` in package.json: a per-ticket table (delivered / total, then the missing files), the problems, and a non-zero exit on any problem. Verify by running `npm run art` on the empty folder (all missing, exit 0) and with a temporary 96×48 `ss_rider_archer_gallop.png` in place (error naming it, exit 1), then remove the temporary file.
- [x] 1.3 `scripts/release.js` / `releaseState.js`: `missingArt` and `artProblems` facts; from version 0.2.0 on each one is a release problem naming the file. Extend `tests/release.test.js`: 0.1.7 with missing art → ready; 0.2.0 with missing art → not ready, naming files; 0.2.0 with a wrong-size file → not ready; 0.2.0 with all art → ready. Verify with `npm test`.
- [x] 1.4 Dev-only `?placeholders=key1,key2` in `PreloadScene` (skip loading those keys, ignored in production builds), per design decision 3. Change `e2e/display.spec.js` so its placeholder test passes the flag and doesn't depend on art being missing. Verify with `npm run e2e -- e2e/display.spec.js`.

## 2. Animated course objects

- [x] 2.1 `src/config/view.js`: `VIEW.objects.frameRate` per animated kind (start: squire 8, chicken 12, pig 10, rival 12, spectator 6, herald 3, cart 8) and `VIEW.depth.fx`. New pure `src/view/tileHash.js` (`tileHash(col, row)`, small integer hash, constant from config) with a unit test: same inputs give the same value, and neighbors differ across a 11×30 grid most of the time. Verify with `npm test`.
- [x] 2.2 `ObjectsView`: sprites instead of images; animations `obj_<key>` made once; character loops started from a start frame picked by `tileHash` of the tile key; target carts animate only while their position changes; swinging target frame from its swing phase; `setFlipX(dir < 0)` for `moves: 'cross'` kinds (chicken, pig); looping strips paused once `finished`; a carried target's rival animates too. Update the file's header comment. Verify with `npm run check` and that `e2e/course-view.spec.js` and `e2e/special-targets.spec.js` pass unchanged.
- [x] 2.3 Browser tests (fixed seeds) in a new `e2e/art.spec.js`: a squire, chicken or spectator on screen shows more than one frame over a second; a right-to-left chicken or pig has `flipX` and a left-to-right one doesn't; a swinging target shows the same frame on two ticks at the same swing phase; no looping object's frame changes after the finish. Verify with `npm run e2e`.

## 3. Impact FX

- [x] 3.1 New `src/view/FxView.js` (design decision 5): pools per FX key, `fx_hit` / `fx_bullseye` on `targetHit` (by `deadCenter`), `fx_splash` on `enteredMud` at the rider, following a moving target like a hit mark, hidden on animation end, oldest reused when the pool is full. Add it to `RideScene`'s pieces between arrows and rider. Config: `VIEW.fx` (pool size, frame rates). Verify with `npm run check`.
- [x] 3.2 Browser tests in `e2e/art.spec.js`: an off-center hit shows a playing `fx_hit` at the landing spot and no `fx_bullseye`; a dead-center hit (dev hook to set the aim, as `e2e/targets.spec.js` does) shows `fx_bullseye` and no `fx_hit`; riding onto mud shows `fx_splash`; the effects played match the ride's `targetHit` / `enteredMud` events one for one (replays already give the same events, so they give the same effects). Verify with `npm run e2e`.

## 4. Ground: scenery and tile variants

- [x] 4.1 `src/courses/days.js`: `scenery` on every day (Days 1–2 `lists`, 3–4 `village`, 5–7 `castle`) and its comment line. Day table tests: every day names a known scenery; an unknown one fails naming the day; Day 3 built from the same seed with two sceneries has the same fingerprint. Verify with `npm test` and that every recorded course fingerprint and replay test still passes.
- [x] 4.2 Scenery from the course's own `day` (a Bonus Range's course carries the day it follows), so the view context needs no new field. `GroundView` as a recycled tile grid (design decision 6): column roles from `trailColumnRange()` and `VIEW.ground.sceneryColumns` (2), variant from `tileHash(col, worldRow)`, rows recycled on scroll, height `tallestPlayfield()` + 1 row, finish row unchanged. Update the header comment. Unit-test the column-role function (11 columns → 2 scenery, 1 grass, 1 edge, 3 trail, 1 edge, 1 grass, 2 scenery) and the variant pick. Verify with `npm run check`.
- [x] 4.3 Browser tests in `e2e/art.spec.js` (the rotation case in `e2e/layout.spec.js`, which runs in the mobile projects): Day 1 outer columns use `tile_lists` and a Day 5 course (dev hook to start a day) uses `tile_castle`; a Bonus Range uses its day's scenery; a screen of trail shows more than one variant; the same world row shows the same variants before and after a rotation (mobile project). Verify with `npm run e2e`.

## 5. Rider shadow

- [x] 5.1 Add `ss_rider_archer_shadow.png` (32×48, 1 frame, SS-22) to the manifest and the SS-22 table in ASSETS.md. `RiderView` draws it one depth below the rider at the ground position with scale 1 plus `VIEW.rider.shadowOffset`, blinking with the rider. Browser test: during a jump the rider's y is above the shadow's, and the shadow's scale stays 1. Verify with `npm test` (manifest sync test) and `npm run e2e -- e2e/art.spec.js`.
- [x] 5.2 Add the shadow file to SS-22's deliverables in Vikunja and attach the current ASSETS.md to SS-21 for david (he asked for it in his SS-21 comment). Verify by reading both tickets back.

## 6. Delivered art (repeat per Art ticket: SS-22, SS-23, SS-24, SS-25, SS-26, SS-27, SS-28)

- [x] 6.1 SS-22 archer on horse: download the attachments to a scratch folder, read each one, copy the PNGs into `src/assets/img/`, `npm run art` clean for SS-22, check at 1× in landscape and portrait (paces, jump, draw / shoot both sides, crash, shadow), list them in ART-LICENSE.md. Fix mismatches with david, or change manifest + ASSETS.md + ticket together. Commit `SS-17: Art from SS-22`. Verify with `npm run check` and `npm run art`.
- [x] 6.2 SS-23 targets: same steps (rings centered and scored where they look; swing and cart frames). Verify with `npm run check` and `npm run art`.
- [x] 6.3 SS-24 obstacles and characters: same steps (mirroring, cheering loops, rival under a carried target). Verify with `npm run check` and `npm run art`.
- [x] 6.4 SS-25 tileset: same steps (no seams between variants, verge edges meet the trail, every scenery, finish row). Verify with `npm run check` and `npm run art`.
- [x] 6.5 SS-26 arrows, pickups and FX: same steps (`fx_dust` delivered but left for SS-18). Verify with `npm run check` and `npm run art`.
- [x] 6.6 SS-27 UI kit: same steps (side panels, top bar, touch strip and buttons in both orientations; meters crop from the left). Verify with `npm run check` and `npm run art`.
- [x] 6.7 SS-28 title, tally and game over: same steps (logo and title backgrounds both orientations, panels with text inside). Verify with `npm run check` and `npm run art`.

## 6b. Changes from the art review (design decision 10)

- [x] 6b.1 Scenery columns: `VIEW.ground.scenery` (tile, frames, `drawnFor` per column from the edge in), `columnTiles` and `usableFrames` in `GroundView`, ground images centered on their column and mirrored per plan. Unit tests for the castle, village and lists plans, repeating the innermost column, an unknown scenery and missing frames; `e2e/art.spec.js` checks Day 1 shows grass then the lists and Day 5 the wall (frame 2, mirrored on the right only) then flagstones or gravel. Verify with `npm run check` and `npm run e2e -- e2e/art.spec.js`.
- [x] 6b.2 Heralds face the trail: `VIEW.objects.facesLeft`, `facesTrailMirrored` in `ObjectsView`. Unit test, and an `e2e/art.spec.js` test that Day 3's heralds are mirrored exactly on the left verge. Verify with `npm test` and `npm run e2e -- e2e/art.spec.js`.
- [x] 6b.3 Swing frames centered on their point of the swing (`swingFrame` rounds). Unit tests: 4 frames at 0, ¼, ½, ¾ of the swing are 0–3, the far end is up the course, every frame gets the same share. Verify with `npm test`.
- [x] 6b.4 Ink text on parchment: `FLOW.ink`, `FLOW.outline`, `colorsOn(scene, key)` in `scenes/text.js`; HUD, Tally, end screen and buttons use ink when their art is delivered; the title's best, hints and version get the outline over the title art. Verify with `npm run check` and screenshots of the title, a course, the Tally and the end screen in landscape and portrait.
- [x] 6b.5 Post the review on the Art tickets: SS-23 swing redraw along the course in the new frame order, and ring band dividers; SS-22/SS-26 keep the drawn-in dust; SS-24 spectator stays 3/4; the extras question. Verify by reading the comments back.

## 7. Final checks and release

- [ ] 7.1 `e2e/production.spec.js`: the production build's `placeholders` registry list is empty. Verify with `npm run art` reporting every ticket complete and `npm run e2e` passing three times in a row with `--workers=2`.
- [ ] 7.2 Manual check: run `npm run dev`, open http://localhost:5177/?seed=123 and check that:
  - The console has no placeholder warning and no errors.
  - At 1× in landscape (960×540 window), play Day 1 through its Bonus Range and Tally: rider paces, jump with shadow, draws and shots both sides, crash and blink all read clearly. Characters animate and face the way they walk. Target carts' wheels turn only while rolling. Swinging targets' art matches where arrows score. Puffs, bullseye flash and mud splash play at the right spots. The lists scenery and tile variants look seamless with no obvious pattern.
  - Start Day 3 and Day 5 (dev hook) and check the village and castle sceneries. Verge objects stay readable over them.
  - In Chrome device mode (iPhone 12 Pro, portrait and landscape), the top bar, touch strip, buttons, title, Tally and end screen show their art and fit.
  - On a real phone (`npm run dev -- --host`, same Wi-Fi), play a course in portrait, rotate mid-course, finish in landscape. Note the frame rate. If the ground grid stutters, switch to the baked texture from design decision 6 before release.
- [x] 7.3 README: `npm run art` and the art workflow (where files go, what the check reports, that release needs all art from 0.2.0). Verify by reading the rendered README section.
- [ ] 7.4 Bump `package.json` to 0.2.0 and add the dated CHANGELOG.md section naming SS-17 (david's art for SS-22 to SS-28, animated objects, impact FX, scenery and tile variants, rider shadow, `npm run art`, release gate; `rulesVersion` stays 6). Verify that `npm run check` passes, changelog test included.
