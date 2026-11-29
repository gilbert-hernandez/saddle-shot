# Tasks

## 1. Finish line in the engine

- [x] 1.1 Add `finishLine(course)` (`length × 32 × SUB`) to `src/core/course.js` and `finished: false` to the state in `src/core/engine.js`. In `step()`, after scrolling and the miss check, set `finished` when the distance reaches the line, cancel a draw in progress with `cancelDraw`, emit `finished` and return before mud, collisions, pickups and the bow; widen the early return to `over || finished`. Add `finished` to the `Event` typedef. Tests in `tests/core/finish.test.js`: exactly one `finished` on a no-input run of a short test course; 600 ticks after it with every input bit leave distance, rider, pace, horseshoes, quiver and picked unchanged; drawing at the line cancels without using an arrow; no draw and no `dryDraw` after it; an arrow fired just before the line lands and scores after it; `over` and `finished` never both true. Verify with `npm test` (the recorded script fingerprint is expected to fail until 1.3).
- [x] 1.2 Add `unresolvedTargets(objects, hit, missed)` to `src/core/targets.js`, and at the top of `step()`, after arrows land, report every unresolved target as `targetMissed` (in course order) once the run is finished and no arrows are in flight. Tests in `tests/core/finish.test.js`: a finish with targets short of their miss line reports each once on the finish tick; with an arrow in flight that will hit one, that one is hit and the rest are missed on the landing tick; after a finish every target is in `targetsHit` or `targetsMissed` and none is in both; nothing more is reported on later ticks. Verify with `npm test`.
- [x] 1.3 Raise `RULES_VERSION` to 2 in `src/config/rules.js`, record the new `SCRIPT_FINGERPRINT` in `tests/core/script.js` (comment naming SS-9), and add a determinism test that rides a course to its finish twice with the same seed and inputs and gets the same finish tick, score and fingerprint. Add a "Finish" paragraph to the README's engine section. Verify with `npm test` (course fingerprints unchanged), `npm run lint` (engine purity) and `npm run typecheck`.

## 2. Whole-course test in Node

- [x] 2.1 Add `tests/core/autopilot.js` (reads the course ahead; keeps to a free trail column, steers around blocking obstacles, jumps jumpable ones, draws toward a verge target and releases when `aimFor` lands inside it; deliberately imperfect) and `tests/core/playthrough.test.js`. Over a fixed set of Day 1 seeds: every run ends finished or over within a tick cap; across the set there is at least one crash, one pickup and one hit; every finished run has every target hit or missed; each run's score equals the sum of its `targetHit` points. A second test rides each seed invulnerable with no input at Trot and requires the finish within 3,600–7,200 ticks (60–120 s). Verify with `npm test` and `npm run coverage` (engine coverage doesn't drop).

## 3. Flow and end screen

- [x] 3.1 Add `courseOutcome(state)` (`null`, `'finished'` or `'out'`, as in design) and `seedFrom(search, dev, fallback)` to `src/util/runFlow.js`, and `FLOW.endDelayMs` (1000) and `FLOW.endHeadings` to `src/config/flow.js`. Tests in `tests/runFlow.test.js`: null while riding, while a crash is still playing on the last horseshoe, and while arrows are in flight; `'finished'` and `'out'` once settled; the seed is parsed only in dev and only for integers 0…2³²−1 (rejects `-1`, `1.5`, `abc`, `4294967296`, missing). Verify with `npm test`.
- [x] 3.2 Wire `CourseScene`: the seed from `seedFrom(location.search, DEBUG.enabled, Date.now() >>> 0)`; each frame check `courseOutcome`, and the first time it's non-null start a `FLOW.endDelayMs` scene timer that calls `leave('GameOver', {result, score, day})`; remove the temporary game-over hookup; the G key passes `{result: 'out', score}`. Rework `GameOverScene` for `{result, score, day}`: heading from `FLOW.endHeadings`, `SCORE n`, PLAY AGAIN button (also Enter) → `CourseIntro {day: 1}`, TITLE button; add the layout entry for the second button. `TallyScene` after Day 7 passes `{result: 'won', score: 0}`. Update `e2e/flow.spec.js` for the new data and buttons. Update the scene header comments. Verify with `npm run e2e -- e2e/flow.spec.js e2e/crash.spec.js e2e/production.spec.js`.

## 4. HUD and finish banner

- [x] 4.1 `UIScene`: add a pace text at `layout.ui.pace` showing TROT/CANTER/GALLOP from the engine, and remove the crowd text and the crowd meter frame (keep their layout entries for SS-10). `PaceLabelView` keeps only the dev MUD flag and scene label. Update `tests/layout.test.js` if needed, and add a check to `e2e/course.spec.js` that spurring changes the HUD pace text and no `CROWD` text is drawn. Verify with `npm test` and `npm run e2e -- e2e/course.spec.js`.
- [x] 4.2 Add `tile_finish` (32×32, SS-25, placeholder color) to `src/assets/manifest.js` and `ASSETS.md` (start/finish line tiles in the tileset ticket's section). In `GroundView`, place three `tile_finish` images across the trail columns with their bottom edge at the finish line, positioned once in world space. In `RiderView`, pause the pace strip once `state.finished`. Verify with `npm test` (manifest ↔ ASSETS.md sync) and `npm run check`.

## 5. Browser playthrough and recording

- [x] 5.1 Add `e2e/playthrough.spec.js` (with any shared helpers in `e2e/support.js`, such as opening the game with a seed). Test 1 opens `/?seed=<fixed>`, goes Title → intro → course, makes the rider invulnerable, spurs to Gallop, taps J/K when a target comes up on that side, waits for the end screen and checks the heading is COURSE COMPLETE, `SCORE n` matches the engine's last score and the score is above 0; then PLAY AGAIN gives a Day 1 course with score 0, 12 arrows and 3 horseshoes on the same seed's course. Test 2 sets `horseshoes` to 1 through the hook, steers into the first obstacle and expects GAME OVER with the engine's score. Both use `test.slow()` and fail on any page or console error. Verify that `npm run e2e` passes three times in a row (run with `--workers=2`: at the default 6 workers this machine times out tests even on the SS-8 commit).
- [x] 5.2 Rewrite `scripts/record.js` to play Day 1 on a fixed seed from Title to the end screen: steering around obstacles and jumping by reading the course through `__GAME__`, shooting at targets, a short pause and resume, then a few seconds on the end screen. Update the README's recording note. Verify by running `npm run dev` and `npm run record`, then watching the video end to end.

## 6. Manual check and release

- [x] 6.1 Manual check: run `npm run dev`, open http://localhost:5177 and press START. Check that:
  - The HUD shows DAY 1, score, quiver, three horseshoes and the pace, and no crowd value. Spurring and reining change the pace text.
  - Obstacles, jumps, mud, targets, the bow, the quiver (EMPTY on a dry draw), arrow bundles and crashes all work in the same course.
  - At Trot the course takes roughly 75 s. The finish banner scrolls into view across the trail and the rider stops on it.
  - An arrow fired just before the line still lands and scores before the end screen opens.
  - The end screen says COURSE COMPLETE with the HUD's final score. PLAY AGAIN and Enter start a new Day 1, and TITLE goes back to the title.
  - Losing all three horseshoes ends on GAME OVER with the score.
  - `?seed=123` gives the same course twice in a row. The production build (`npm run build && npm run preview`) ignores it.
  - The console shows only the placeholder warning.
- [ ] 6.2 Attach the `npm run record` video (.mp4, or .webm) to SS-9 in Vikunja and note the change name and attachment in a comment. Verify that the attachment shows on the ticket.
- [x] 6.3 Bump `package.json` to 0.1.0 and add the dated CHANGELOG.md section naming SS-9 (finish line, `rulesVersion` 2, end screen with score and PLAY AGAIN, HUD pace, `?seed=` in dev, playthrough tests, recording). Verify that `npm run check` passes, changelog test included.
