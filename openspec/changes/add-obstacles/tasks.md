# Tasks

## 1. Engine on a course

- [ ] 1.1 Add `RULES.obstacles` (rider box, per-kind boxes, cross rates, rival forward share and cut rows, `lookRows`), `RULES.mud`, `RULES.crash` and `RULES.horseshoes` to `src/config/rules.js`; add `courseFor(day, seed)` (cached, frozen courses) to `src/core/course.js`; tests: the same day and seed return the same frozen object, different keys give different courses, the cache stays bounded; verify `npm test`
- [ ] 1.2 Make `createState(seed, day = 1)` record `day`, `seed`, `horseshoes`, `over`, `rider.crash` and `rider.safe` (an invalid day throws), and give `step` the optional `course` argument; add `fixtureCourse(rows, dirs)` and `emptyCourse()` to `tests/core/helpers.js`, and move the existing engine, rider and determinism tests that ride open ground onto `emptyCourse()`; re-record the engine fingerprint; verify `npm test` and `e2e/engine.spec.js` pass

## 2. Static obstacles, mud and crashes

- [ ] 2.1 Add `src/core/obstacles.js`: hitbox for an object at a distance, overlap test, and the nearby-object lookup (binary search, ±`lookRows`); tests: boxes for each static kind, edge-touching boxes don't overlap, the lookup finds objects at the window edges and none outside it; verify `npm test`
- [ ] 2.2 Crash rules in `step`: collisions after scrolling, jumpable vs blocking, `crashed` event, horseshoe loss, crash state (no scroll, input ignored, `held` kept), respawn rows back at Trot in the nearest lane center, `respawned` event, invulnerability that lasts until clear; tests in `tests/core/crash.test.js` with one-object fixtures for hay, fence, barrel, cart and squire (ride into it, ride beside it, jump it), frozen crash state, respawn position and pace, passing back through the same obstacle while invulnerable, no ghost press after a held key; verify `npm test`
- [ ] 2.3 Horseshoes and the end of a run: `over` and `outOfHorseshoes` on the last crash, and a run that is over changes nothing but the crash timer; tests: three crashes end the run with both events on the last tick, 600 more ticks with any input change nothing and emit no `respawned`; verify `npm test`
- [ ] 2.4 Mud: speed cap while on the ground over mud, easing back afterward, `enteredMud` once per patch, no slowdown while airborne; tests at Trot and Gallop, jumping over mud, two patches in a row emit two events; verify `npm test` and that `src/core/obstacles.js` and `engine.js` are fully covered by lines in `npm run coverage`

## 3. Moving obstacles and the course checker

- [ ] 3.1 Legend: add `q` squire, `k` chicken, `p` pig and `r` rival with `moves` and `footprint`; `buildCourse` gives moving objects a `dir` (seeded draws after the segment order, forced for edge-column rivals); tests: the legend scenario, Day 4 for 50 seeds has both directions and edge rivals always start on the trail, segment order unchanged by the draws, integer-only output; verify `npm test`
- [ ] 3.2 `objectPosition(object, distance)` for crossers and rivals, used by the collision lookup; tests: a chicken is in its written column at its row and on the far side before it, a pig moves more slowly than a chicken, a rival starts one column over and has reached its column by `cutEndRows`, its gap closes at the configured share, positions are integers and repeatable; verify `npm test`
- [ ] 3.3 Checker footprints in `courseCheck.js`: moving tiles marked `jump` or `block`, both directions combined for a segment and the given `dir` for a course, footprint rows kept out of seams; tests: the "pig closes the only lane" fixture fails, the same with an open lane passes, a chicken row is jumpable, a footprint in a seam fails; verify `npm test`
- [ ] 3.4 Engine-vs-checker agreement test: for chicken, pig and rival, each direction and each pace, ride the real engine straight down each lane on the ground past a lone fixture and assert a crash in the written column and none in any lane the footprint leaves open; adjust starting footprints or rates until it passes; verify `npm test`

## 4. Content and docs

- [ ] 4.1 Add the 5 segments (`chicken-run`, `squire-post`, `pig-crossing`, `rival-cut`, `rival-gauntlet`), add the new kinds to the day kinds (chicken Day 1, squire and pig Day 2, rival Day 4) and the new ids to the pools; re-record the course fingerprints; verify `npm test` (all segments valid, 1,400 built courses valid, day-table tests) and `npm run course -- 4 12345` shows rivals
- [ ] 4.2 README: obstacles section (jumpable vs blocking, mud, crash and respawn, horseshoes, the new symbols, how moving objects are written at their meeting tile, footprints and the agreement test, where the tunables live); verify the README's example segment with a pig still passes `validateGrid` by copying it into a scratch test once

## 5. Scene hookup and release

- [ ] 5.1 `CourseScene`: build the run with `createState(seed, day)`, place moving objects with `objectPosition`, play the crash placeholder animation, blink while invulnerable, show `MUD` in the dev label, call `gameOver()` once the run is over and the crash state has finished; `UIScene` hides lost horseshoe icons; verify `npm run check` and the existing e2e specs pass
- [ ] 5.2 Add `e2e/crash.spec.js`: read the course from `window.__GAME__`, steer into the lane of the first blocking obstacle, and check that the engine's horseshoes drop to 2 and a horseshoe icon hides; verify `npm run e2e` three times in a row without flakes
- [ ] 5.3 Manual check: run `npm run dev`, open http://localhost:5177, start Day 1 and confirm that riding into hay on the ground crashes and jumping it doesn't, mud visibly slows the rider and the speed recovers, chickens run across and can be jumped, after a crash the rider freezes, restarts a few rows back at Trot and blinks, and a horseshoe icon disappears; start Day 4 and confirm pigs, squires and rivals cut across fairly; crash three times and confirm the game goes to Game Over after the crash; the console shows only the placeholder warning
- [ ] 5.4 Bump `package.json` to 0.0.5 and add the dated CHANGELOG.md section naming SS-5; verify `npm run check` passes (changelog test included)
