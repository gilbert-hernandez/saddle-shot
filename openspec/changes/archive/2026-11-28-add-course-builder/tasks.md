# Tasks

## 1. Format, legend and lint

- [x] 1.1 Add `RULES.course` (`seamRows`, `laneChangeRows`, `jumpGapRows`, `targetGapRows`) to `src/config/rules.js`; extend the purity lint to `src/courses/**` with its own allow-list (`./*.js`, `../config/rules.js`) and let core import `../courses/*.js`; verify `npm run lint` passes, that a core file importing `../courses/x.js` passes, and that a course file importing `../core/engine.js` or using `Math.random()` fails
- [x] 1.2 Add `src/courses/legend.js` (the symbol table from design.md) and `parseSegment` in `src/core/courseCheck.js` (11-character rows, reversed so row 0 is the bottom, errors naming segment, row and character); tests with inline ASCII fixtures for a good segment, a short row, an unknown symbol, and a cart written at its bottom row; verify `npm test`
- [x] 1.3 Add `validateGrid` to `courseCheck.js` with placement, overlap, multi-row, seam and target-gap checks; tests: barrel on a verge, target on the trail, overlapping or clipped cart, busy seam, targets too close on one side and fine on opposite sides; verify `npm test`
- [x] 1.4 Add the passability search to `validateGrid` (blocking cells, jump gap, lane-change rows, furthest row reported on failure); tests: wall of barrels fails, row of hay with clear rows passes, two jumps closer than the gap fail, a lane change that is too tight fails and one with room passes, a zig-zag course passes; verify `npm test` and that `src/core/courseCheck.js` is fully covered by lines in `npm run coverage`

## 2. Segments and day table

- [x] 2.1 Add `src/courses/segments.js` with 3 calm segments and the first 6 busy ones (tiers 1–2) and `tests/core/segments.test.js`: unique ids, tier 0–4, calm segments hold no obstacles, every segment parses and has no problems from `validateGrid`; verify `npm test`
- [x] 2.2 Add 6 more busy segments (tiers 3–4, carts, heralds, banners, tight lane changes) and `src/courses/days.js` plus `src/courses/index.js`; tests: 7 entries, lengths never decrease, each pool has a calm and two busy segments, names only real ids, and every segment in a pool uses only that day's kinds; verify `npm test`

## 3. Building courses

- [x] 3.1 Move the FNV-1a hash into `src/core/hash.js` (`hashJson`) and use it from `fingerprint`; verify the recorded engine fingerprint test and `e2e/engine.spec.js` still pass unchanged
- [x] 3.2 Add `buildCourse(day, seed)` in `src/core/course.js` (per-day course seed, calm opening, weighted picks with no back-to-back repeat, busy-run breathers, length, closing calm, placed and sorted objects); tests: same input gives identical courses, 50 seeds give at least two orders, invalid day and seed errors, integer-only output, calm ends, no busy run longer than `maxBusyRun`, length bounds, a course built never touches a run state; verify `npm test`
- [x] 3.3 Add `courseToAscii(course)` and run every day's course for 200 seeds through `validateGrid`; add the recorded course fingerprint per day for seed 12345; tests: a one-segment course prints back as the segment's rows, all 1,400 courses pass, recorded fingerprints match; verify `npm test` runs in under 10 s total
- [x] 3.4 Add `scripts/course.js` and the `course` npm script (prints the course with segment ids beside the rows, then "valid" or the problems, and exits non-zero on problems or bad arguments); verify `npm run course -- 3 12345` prints a readable Day 3 and `npm run course -- 9 1` fails with a clear message
- [x] 3.5 Add a course section to the README (row and column conventions, the legend, how to write a segment, the day table fields, the spacing rules, `npm run course`, and that course edits mean updating the course fingerprints and, once scores exist, `rulesVersion`); verify the example segment in the README parses and passes `validateGrid` by copying it into a scratch test once

## 4. Scene hookup and release

- [x] 4.1 Make `CourseScene` build the course for its day from its seed and draw one placeholder per object at its row, scrolling with `world.distance` and hidden off screen; remove the hard-coded placeholders and wrap-around; expose the course on `window.__GAME__` in dev builds; verify `npm run check` and the existing e2e specs pass
- [x] 4.2 Add an e2e test: in Day 1, the course on `window.__GAME__` equals `buildCourse(1, seed)` for the scene's seed, and after the run scrolls past the first busy segment at least one obstacle image has been on screen; verify `npm run e2e` three times in a row without flakes
- [x] 4.3 Manual check: run `npm run dev`, open http://localhost:5177, start Day 1 and confirm that the course opens calm, obstacles appear only on the trail and targets, spectators and banners only on the verges, objects scroll at the ground's speed and speed up with W, the cart placeholder is two tiles tall, nothing repeats on a loop, and after the closing calm segment no more objects come; start Day 3 and confirm it's busier, with carts and penalty objects; the console shows only the placeholder warning
- [x] 4.4 Bump `package.json` to 0.0.4 and add the dated CHANGELOG.md section naming SS-4; verify `npm run check` passes (changelog test included)
