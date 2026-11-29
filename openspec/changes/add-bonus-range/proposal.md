# Proposal

## Why

Vikunja: **SS-13**. Target version: **0.1.4** (patch bump). Each day of the tournament (SS-12) is followed by a Bonus Range that is still a stub: one CONTINUE screen that adds nothing. The game's run shape calls for a short, timed gauntlet after every course: a burst of targets and jumps where a crash is cheap. It gives the player a second way to score each day and a reason to push the pace. This change makes the range real and puts its points into the run score.

## What Changes

- **A real Bonus Range after every finished course, Day 7 included.** It is a short course stitched from **its own segment pool** (new `range-*` segments packed with verge targets, pennants, hay bales, fences and arrow bundles; no moving obstacles and no penalty objects). It is built from the run seed and the day with its own mix, so every day's range is different and none of them changes the day's course.
- **Timed.** The range has a time limit (`RULES.range.timeTicks`, 18 s to start). The limit is set below the time a Trot takes to ride the range and above Canter's, so the player has to pick up the pace. When time runs out the range ends, not finished.
- **A crash ends the range early and costs no horseshoe.** Arrows still in flight land and score, as at a course's finish.
- **Same scoring.** Ring points, the dead-center bonus, the pace multiplier and the crowd multiplier work as on a course. The range starts at Trot with a full quiver, an empty crowd meter and a range score of 0.
- **Finishing bonus.** Crossing the range's finish line before time runs out (which also means no crash) adds `RULES.range.finishBonus` points (200 to start).
- **Run score.** The range's points (hits plus any finishing bonus) are added to the run score as their own entry on the day's record, kept apart from the day score.
- **BREAKING (tournament rules):** finishing Day 7's course no longer wins the run at once. Day 7's Bonus Range is ridden first, and the run is won when it ends. A range can never lose the run.
- **Engine.** A run state now has a kind: a `course` (as now) or a `range`. A range uses the range course, ends on a crash, a finish or time running out, and never takes a horseshoe. A new `timeUp` event fires when time runs out.
- **Scenes.** The BonusRange stub becomes a playable scene: a short intro card (BONUS RANGE, the day, the time limit, START or Enter), then the ride with the same views, keys and pause as a course, then the Tally. The HUD shows RANGE in place of the day and a countdown, and keeps showing the run score, arrows, pace and crowd. The Tally gets two lines between CLEAN COURSE and RUN SCORE: `BONUS RANGE <points>` and `RANGE FINISH +200` or `NO`. In dev builds, the end-course key also ends a range as finished.
- **`npm run sim`.** The sim rides every day's range too and reports range finish rate, crashes and score spread per day. Tournament runs include the ranges. The bot spurs to Canter in a range so it can beat the clock.
- **`rulesVersion` rises to 6**, because run scores now include the ranges and the Day 7 win waits for its range. Day course fingerprints stay the same, and range fingerprints are recorded for Days 1–7.
- **Tests.** Unit tests for range scoring (same ring points as a course), the early end on a crash with no horseshoe lost, time running out, the finishing bonus, range building and validation over 200 seeds, the tournament stages (course → range → next day, the Day 7 win after its range) and a whole tournament replaying with its ranges. Playwright tests walk a range with the dev key, ride Day 1's range in the scripted playthrough, and check the Tally lines.

## Non-goals

- The full tally breakdown (accuracy, bullseyes, crowd peak, pace bonus), run records, replay verification and personal bests (SS-14). The range's points are kept on the day record so SS-14 can show and record them.
- Range art, a real intro screen and the HUD layout (SS-15, SS-17), and touch controls (SS-16).
- Balancing (SS-18): the range length, time limit, pool weights and finishing bonus are starting values; the sim reports them and nothing is tuned against it here.
- A range that gets harder by day. Every day draws from the same range pool; only the seed changes.
- Moving targets, rivals or penalty objects in the range.
- No horseshoes from the range, either won or lost.

## Capabilities

### New Capabilities
- `bonus-range`: the timed gauntlet after each course: its course and pool, the time limit, the early end on a crash with no horseshoe lost, scoring and the finishing bonus.

### Modified Capabilities
- `tournament`: each finished day is followed by its range; range points go into the run score as a separate entry; the run is won after Day 7's range; the day record carries the range.
- `core-engine`: a run state is a course or a range; the `timeUp` event; the rules version rises to 6.
- `course-builder`: range segments and the range table; ranges are built from the run seed and day with their own mix and pass the same checks; range fingerprints are recorded.
- `game-flow`: a finished course goes to a playable Bonus Range, then the Tally; Day 7's win comes after its range; the Tally shows the range lines.
- `hud`: shows RANGE and a countdown during a range.
- `simulation`: rides the ranges and reports them per day; tournaments include them.
- `project-setup`: the dev end-course key also ends a range; the dev walk through the days rides through the ranges.
- `browser-testing`: flow and playthrough coverage go through a real range.

## Impact

- Engine: `src/core/engine.js` (`createState(seed, day, {horseshoes, kind})`, range rules in `step`: crash ends with no horseshoe lost, time limit, `timeUp`); `src/core/course.js` (shared stitching; new `buildRange` / `rangeFor`); `src/core/tournament.js` (`stage`, `startRange`, `endRange`, the win after Day 7's range, range on the day record); `src/config/rules.js` (`range` block, `RULES_VERSION` 6).
- Data: new `src/courses/range.js` (range table: length, pool, maxBusyRun, kinds); `range-*` segments in `src/courses/segments.js`; `src/courses/index.js` exports.
- Checks: `src/core/courseCheck.js` and the segment tests keep range segments out of day pools and day segments out of the range pool.
- Sim: `src/sim/autopilot.js` (pace option), `src/sim/sim.js` (rideRange, range lines in the report).
- Scenes and UI: `BonusRangeScene` (real ride, shared with `CourseScene` through a common base or helper), `UIScene` (range mode, countdown), `TallyScene`, `src/util/runFlow.js` (`afterCourse`, `afterRange`, tally lines), `src/config/flow.js`, `src/config/layout.js` (range intro, timer, the extra tally lines).
- Tests: new `tests/core/range.test.js`; updates to the `tournament`, `course`, `courseCheck`, `segments`, `determinism`, `sim` and `runFlow` tests; e2e `flow.spec.js`, `playthrough.spec.js`, `support.js`.
- README ("Bonus Range" section), `package.json` 0.1.4, CHANGELOG. No new dependencies.
