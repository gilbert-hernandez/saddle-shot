# Tasks

## 1. Bow rules in isolation

- [ ] 1.1 Add `RULES.bow`, `RULES.quiver` and `RULES.pickups` to `src/config/rules.js` with the starting values from design.md; add `src/core/bow.js` with `drawRange(draw)`, `wobbleAmount(draw)`, `buildArrow(...)` (endpoints, flight, drift, seeded wobble returning the new RNG state) and `arrowPosition(arrow)`; tests in `tests/core/bow.test.js`: range at minimum, half and full draw and past full, integer outputs, flight from sideways distance only, drift = speed × flight at Trot and Gallop, no wobble and RNG untouched at or before full draw, wobble within the cap over 200 seeds and not always zero, same seed same landing, `arrowPosition` hits both endpoints; verify `npm test` and `npm run lint` (purity rules)

## 2. Bow in the engine

- [ ] 2.1 Add `quiver`, `bow`, `arrows` and `picked` to `createState`; in `step`, advance and land arrows first every tick (`arrowLanded` with `offField`), count reload down, then after collisions handle draw start, hold, release and cancel, and dry draws, with the new events and their types in the `Event` typedef; tests in `tests/core/bow.test.js` on `emptyCourse()`: draw and fire, too short cancels, both sides start nothing, other side ignored while drawing, press during reload, held through reload starts on the first ready tick, 12 shots empty the quiver and the 13th press reports `dryDraw`, landing `flight` ticks after the fire tick, pace change in flight doesn't move it, off-field shot from the left trail edge, two arrows in flight land in order; verify `npm test`
- [ ] 2.2 Crashes and the end of a run: a crash (on its first tick) cancels a draw with `drawCancelled` and keeps the arrow, arrows in flight still land during the crash and after `over`, no draw starts during a crash or once over, a bit held through a crash doesn't start a draw after respawn until pressed again; tests with a one-barrel fixture from `tests/core/helpers.js`; verify `npm test`
- [ ] 2.3 Replace the "draw bits reserved" test with "draw bits act" (the script with and without draw bits ends with different quivers) and re-record `SCRIPT_FINGERPRINT` in `tests/core/script.js`; update the `INPUT` comments in `src/core/input.js`; verify `npm test` and `npm run e2e -- e2e/engine.spec.js` (browser and Node still agree)

## 3. Pickups

- [ ] 3.1 Add `touchingPickups(objects, x, distance)` to `src/core/obstacles.js` and collect bundles in `step` (tile keys in `picked`, cap at `quiver.max`, `pickedUp` event, left alone with a full quiver, not during a crash); tests in `tests/core/pickups.test.js` with fixtures: pick up at 3 arrows, capped at 10 → 12, collected once across a crash and respawn behind it, full quiver leaves it and it can be collected after firing and respawning, collected in the air while jumping; verify `npm test` and that `bow.js`, `engine.js` and `obstacles.js` are fully covered by lines in `npm run coverage`

## 4. Docs

- [ ] 4.1 README: in the engine section, draw bits no longer reserved and the full event list; a new Bow section (hold to draw, release to fire, minimum draw, range from draw strength, forward drift and leading, wobble past full draw and that it uses the run RNG, reload, quiver of 12, bundles and the collected-once rule, landing only counts, where the tunables live, why target spacing stays at 3 rows); update the `a` row of the course symbol table; update the comment on `targetGapRows` in `rules.js`; verify `npm run check` (format and lint)

## 5. Scene hookup and release

- [ ] 5.1 `CourseScene`: map Q / E to `DRAW_LEFT` / `DRAW_RIGHT`, read `step()` events, show the draw frame and draw meter (shaking by `wobbleAmount`), draw arrows in flight with `arrowPosition` and a small arc, leave pooled `arrow_stuck` sprites (max 48) where arrows land, hide collected bundles; `UIScene` shows the engine's quiver and flashes `EMPTY` on `dryDraw`; verify `npm run check` and the existing e2e specs pass
- [ ] 5.2 Add `e2e/bow.spec.js`: hold E for about 30 ticks, release, and check through `window.__GAME__` that the quiver drops to 11 and an `arrow_stuck` mark appears after the flight; hold Q and E together and check nothing fires; verify `npm run e2e` three times in a row without flakes
- [ ] 5.3 Manual check: run `npm run dev`, open http://localhost:5177, start Day 1 and confirm that holding Q or E fills the meter and releasing fires an arrow to that side that lands farther with a longer draw; at Gallop arrows visibly land farther ahead than at Trot; holding past full draw shakes the meter and scatters landings; a quick tap fires nothing; a second shot right after the first waits for the reload; firing 12 arrows empties the quiver and the next press flashes `EMPTY`; riding over a bundle refills the count and hides the bundle; crashing mid-draw cancels it without losing an arrow; the console shows only the placeholder warning
- [ ] 5.4 Bump `package.json` to 0.0.6 and add the dated CHANGELOG.md section naming SS-6; verify `npm run check` passes (changelog test included)
