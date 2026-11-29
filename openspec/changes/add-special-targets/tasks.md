# Tasks

## 1. Target rules (pure)

- [x] 1.1 Kind values and pennants: add `value` to every kind in `RULES.targets.kinds` and the new kinds `pennant` (radius 8, dead-center 1, value 2), `targetSwing` (12), `targetCart` (14) and `targetCarried` (12), all value 1, with a comment block. `hitPoints` takes `value` (default 1) and returns `base = ring × value + bonus`; the engine passes the target kind's value. Tests in `tests/core/targets.test.js`: butt bases unchanged; pennant ring 10 = 20, dead center at Gallop = 50 (base 25); 9 px from a pennant's center misses. Verify with `npm test`.
- [x] 1.2 Motion: add `RULES.targets.swing` (`periodTicks: 96`, `amplitudePx: 8`), `cart` (`travelRows: 2`, `speed: 128`) and `carried` (`num: 1`, `den: 2`, `rideRows: 8`). In `src/core/targets.js` add the 32-entry integer `SWING` table and make `targetCenter(object, clock)` handle every kind (still kinds ignore `clock`; `Placed` gains optional `phase`). New `tests/core/specialTargets.test.js`: swing over one period (only y moves, within amplitude, reaches both ends, back after one period, phases differ); cart over one cycle (stays in its column and stretch, steady steps except at the turns, reaches both ends); carrier waiting, level with its row at the meeting distance, falling behind after; same inputs give the same position. Verify with `npm test` and `npm run lint` (engine purity: no `Math.sin`).
- [x] 1.3 Lookups and misses: `movingTargets(objects)` cached in a `WeakMap`; `targetAt(objects, x, y, clock)` checks still targets through `nearby` and moving ones from the list, ties to course order; `missLine(object)` per kind as in design; `targetsPassed` includes moving targets and returns course order. Tests: a moving target far from its written row is found; a spot where a still butt and a cart overlap picks the nearer center; aiming where a cart was at release misses once it has moved more than its radius; miss lines for each kind; the "out of reach once missed" check extended to swing, cart and carrier (including after a respawn). Verify with `npm test`.

## 2. Course data and building

- [x] 2.1 Legend: add `P`, `S`, `C` (`rows: 2`) and `R` with category `target` and `moves` `'swing'`, `'roll'`, `'carried'` (no footprint); update the header comment and the `Motion` typedef. In `src/core/course.js`, keep the direction loop to `cross` and `rival` and add the phase loop after it. Tests in `tests/core/course.test.js`: phases within their cycles over 50 Day-7 seeds with at least two different; carriers have no phase; the existing direction tests still pass. Verify with `npm test` (Day 1 fingerprint unchanged).
- [x] 2.2 Course checks: in `validateGrid`, add the sweep check for cart and carrier targets (inside the segment, no other object in their column over the sweep). Tests in `tests/core/courseCheck.test.js`: a cart rolling into a spectator fails naming both; a carrier too near the top fails naming it; a valid cart and carrier pass; a carrier on the verge never blocks the route search. Verify with `npm test`.
- [x] 2.3 Segments and days: add `pennant-lists` (tier 0), `swing-posts` (tier 1), `cart-verge` (tier 2) and `carrier-ride` (tier 3, at least 14 rows) to `src/courses/segments.js`; add the kinds to Days 2–7 (`DAY_5_KINDS` for 5–7) and the segments to the pools as in design. Update `tests/core/segments.test.js` for the day-table rules (Day 1 has no special target; carriers only on Days 5–7, each of which has one in its pool). Re-record Days 2–7 in `COURSE_FINGERPRINTS` with a comment naming SS-11. Check a few courses by eye with `npm run course -- 5 12345`. Verify with `npm test` (all built courses pass for 200 seeds).

## 3. Engine wiring and determinism

- [x] 3.1 Pass `{tick: state.tick, distance: state.world.distance}` to `targetAt` in `scoreLandings` (`targetsPassed` and `missLeftovers` need no clock: every miss line is a rider distance). Raise `RULES_VERSION` to 4 and re-record `SCRIPT_FINGERPRINT` only if it moves. Add a determinism test: a test course with one of each special target, a scripted run that hits each moving target, run twice, with identical `targetHit` events, score and fingerprint. Verify with `npm test`.
- [x] 3.2 Autopilot: `tests/core/autopilot.js` picks targets by their current center and checks `targetAt` with the clock predicted for the landing tick (`tick + flight`, `distance + speed × flight`). Update `tests/core/playthrough.test.js` so the seeds cover Days 2–7 too and assert at least one hit on each special kind across the runs. Add the "Special targets" section to the README (kinds, values, how each moves, days) and the four symbols to the legend table. Verify with `npm test`, `npm run coverage` (engine coverage doesn't drop), `npm run lint` and `npm run typecheck`.

## 4. View

- [x] 4.1 `ObjectsView`: art for `pennant`, `targetSwing` and `targetCart`; the carrier as `char_rival_gallop` with a `target_butt_small` image on top; every moving target placed each frame from `targetCenter(object, {tick, distance})`. `PopupsView` floats points above the target's center on the landing tick. Verify with `npm run check`.
- [x] 4.2 `ArrowsView`: hit marks on moving targets stored as `{key, dx, dy}` and drawn at the target's current center plus the offset; still targets keep world-space marks; the mark limit covers both. Verify with `npm run check`.
- [x] 4.3 Add `e2e/special-targets.spec.js` (helpers `startDay` and `rideTo` in `e2e/support.js`): on a fixed seed, start Day 5 from Title through `window.__GAME__`, shoot a pennant and check the score and popup show the doubled points (`+16`); shoot a rider-carried target where `targetCenter` says it will be on the landing tick, check it is hit and that its hit mark moves up the course with it over the next frames. (That a carrier never crashes the rider is covered by the engine test in `tests/core/specialTargets.test.js`.) Update `e2e/playthrough.spec.js` to aim with the clock. All tests fail on any page or console error. Verify that `npm run e2e -- --workers=2` passes three times in a row.

## 5. Manual check and release

- [ ] 5.1 Manual check: run `npm run dev`, open http://localhost:5177/?seed=123 and, on the title screen, run `__GAME__.scene.getScene('Title').scene.start('CourseIntro', {day: 5})` in the console (reload and do the same for Days 2–4 and 7). Check that:
  - Pennants are small and a ring 10 hit floats `+20` at Trot.
  - Swinging targets swing toward and away from the rider at a steady rhythm, not all in step, and keep swinging during a crash.
  - Cart targets roll up and down their verge and turn at the ends; a hit mark rides with the cart.
  - A rival with a target waits, rides up the verge as you approach, is passed, and never crashes you; hitting it scores.
  - Aiming where a moving target will be (not where it is) hits it.
  - Day 1 looks exactly as before.
  - A run on `?seed=123` played the same way gives the same score.
  - The console shows only the placeholder warning.
- [x] 5.2 Bump `package.json` to 0.1.2 and add the dated CHANGELOG.md section naming SS-11 (pennant, swinging, cart-mounted and rider-carried targets, kind values, scoring at impact, new segments and day kinds, `rulesVersion` 4, Days 2–7 course fingerprints, tests). Verify that `npm run check` passes, changelog test included.
