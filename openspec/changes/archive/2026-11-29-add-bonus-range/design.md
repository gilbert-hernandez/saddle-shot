# Design

## Context

See proposal.md for why. What exists today:
- `src/core/tournament.js`: `createTournament`, `startDay`, `endDay`, `runScore`. `endDay` appends a day record, adds the day score and then moves to `day + 1`, `result: 'won'` after Day 7, or `'lost'`.
- `src/core/engine.js`: `createState(seed, day, {horseshoes})` starts one course; RNG `(seed ^ imul(day − 1, 0x85ebca6b)) >>> 0`. A crash takes a horseshoe and respawns 3 rows back; `over` means out of horseshoes. `step(state, input, course = courseFor(day, seed))`.
- `src/core/course.js`: `buildCourse(day, seed)` stitches from `DAYS[day − 1]` (length, pool, maxBusyRun) with RNG `seed ^ imul(day, 0x9e3779b1)`, then draws directions for moving obstacles and phases for special targets. `courseFor` caches frozen courses (limit 8).
- `src/core/courseCheck.js`: `parseSegment`, `validateGrid`; the segment tests check day pools against each day's kinds.
- Scenes: `CourseScene` runs the engine at a fixed step, draws through `src/view/*`, launches `UI`, handles pause and the dev keys T (end course) and G (game over). `UIScene` reads `this.scene.get('Course').engine` and `.tournament`. `BonusRangeScene` is a CONTINUE stub. `TallyScene` shows `tallyLines`. `runFlow.afterCourse` picks `BonusRange` or `GameOver`.
- `src/sim/autopilot.js` never changes pace (it rides at Trot). `src/sim/sim.js` has `rideState`, `rideDay`, `rideTournament`, `simulate` and `formatReport`.
- Speeds: Trot 384, Canter 576 sub-px per tick, so a 32 px row takes 21.3 ticks at Trot and 14.2 at Canter.

## Goals / Non-Goals

**Goals:** a range that reuses the engine, views and checks instead of copying them; course runs (states, events, fingerprints, course fingerprints) unchanged; the tournament stays plain JSON with the range kept apart on the day record for SS-14; the sim and the bot cover ranges.

**Non-Goals:** a per-day range table; new object kinds; range art.

## Decisions

- **A range is an engine run with a flag, not a second engine.** `createState(seed, day, {horseshoes, range: true})` adds `range: true` to the state; course states get **no new field**, so course fingerprints and the recorded playthrough fingerprints stay the same (only `rulesVersion` moves, as with every bump). `step` picks the course with `state.range ? rangeFor(day, seed) : courseFor(day, seed)`. In a range:
  - **Crash:** the same crash handling (draw cancelled, crowd drop, `crashed` event, 45-tick freeze) but `horseshoes` is unchanged, `over` is set at once, and when the freeze ends there is no respawn (the existing `state.over` branch already skips it). The `crashed` event reports the unchanged horseshoes; there is no `outOfHorseshoes`.
  - **Time limit:** checked right after the `over`/`finished` early return, before press edges: when `tick >= RULES.range.timeTicks`, the draw in progress is cancelled, `timeUp` is emitted, and the state gets `over: true, timeUp: true`. The rider stops as at the finish line. From then on the existing early return freezes everything while arrows keep landing.
  - **Leftover targets:** when a range is over or finished with no arrows in flight, unresolved targets count as missed, as at a course's finish, so accuracy is complete.
  - **RNG:** `(seed ^ imul(day − 1, 0x85ebca6b) ^ RANGE_SALT) >>> 0`, with a fixed odd constant, so a range never replays its course's wobble draws.
  *Why:* scoring, the crowd, the bow, pickups and collisions are the same rules, so the range scores "the same ring scoring" by construction. *Alternative:* a separate `rangeStep`. Rejected: it would copy most of `step` and drift.
- **`courseOutcome` works unchanged.** A range that crashed or timed out has `over: true`; once the crash has played out (`rider.crash === 0`) and arrows have landed it returns `'out'`, a finished one returns `'finished'`. The range scene reads `finished` and `timeUp` from the state for the tournament.
- **Range table and segments.** New `src/courses/range.js` exports `RANGE = {length, pool, maxBusyRun, kinds}`: `length` 52 rows before the closing calm segment, `maxBusyRun` 3, kinds `hay, fence, arrowBundle, targetLarge, targetSmall, pennant`. About 6 new segments in `segments.js` with ids starting `range-` and their own calm (tier 0) and busy entries: target lines on both verges at the target gap, pennant rows, hay and fence lines to jump on a clear route, one arrow bundle per busy segment. They pass `validateGrid` like any segment. Tests check: every range segment id starts with `range-`; no day pool names one; the range pool names only them; every range segment keeps to `RANGE.kinds`.
- **Shared stitching.** `buildCourse` is split into `stitch(plan, rng)` (order, offsets, objects) and the post-passes (directions, phases). `buildRange(day, seed)` calls `stitch(RANGE, rng)` with RNG `seed ^ imul(day, 0x7f4a7c15)` (a different constant from the course's). Ranges have no moving objects, so the post-passes draw nothing, but they still run, so a moving kind added to the range later is handled. `rangeFor` caches frozen ranges in the same cache, keyed `range:day:seed`. `buildCourse` output stays byte-for-byte the same; the existing course fingerprint test proves it.
- **Time limit against length.** `RULES.range = {timeTicks: 1080, finishBonus: 200}` (18 s). Built ranges run 60–66 rows (52 plus a closing calm segment). Trot covers 1080 / 21.3 ≈ 50 rows in the limit and Canter ≈ 75, so Trot never finishes and Canter always does. A test builds every day's range for 200 seeds and checks `trotRows(timeTicks) < length < canterRows(timeTicks) − 4` (4 rows of margin for easing up from Trot and a few lane changes), so retuning either number in SS-18 can't silently break the promise.
- **Tournament stages.** The tournament gets `stage: 'course' | 'range'` (new tournaments: `'course'`).
  - `endDay(t, state)`: requires `stage === 'course'` and a course state. As today for the record, horseshoes and score. A finished day now sets `stage: 'range'` and keeps `day` and `result: null`, Day 7 included. A lost day sets `result: 'lost'`.
  - `startRange(t)`: requires `stage === 'range'`; returns `createState(seed, day, {horseshoes: t.horseshoes, range: true})`.
  - `endRange(t, state)`: requires `stage === 'range'`, a settled range state of that day, and horseshoes equal to the tournament's (a range can't change them). `bonus = state.finished ? RULES.range.finishBonus : 0`, `points = state.score + bonus`. Replaces the last day record with one that has `range: {score, finished, timeUp, bonus, points}`, adds `points` to `score`, then Day 7 → `result: 'won'`; otherwise `day + 1, stage: 'course'`.
  - `runScore(t, state)` is unchanged (`t.score + state.score`), so the HUD's run score during a range is already right.
  *Why a stage field:* scenes started straight from dev tools and tests need to know which step is next without inferring it from the records, and SS-14's records want it explicit.
- **Scenes share a ride base.** New `src/scenes/RideScene.js` holds what `CourseScene` does today: the fixed step, view pieces, camera, keyboard, pause, launching `UI`, waiting for `courseOutcome` and the end delay. Subclasses give: how to start the engine and get the course (`startDay` + `courseFor` / `startRange` + `rangeFor`), what to do when it settles, and their dev keys. `CourseScene` keeps its key `'Course'`; `BonusRangeScene` keeps `'BonusRange'`. `UIScene` is launched with `{tournament, ride: <scene key>}` and reads the engine from that scene instead of a hard-coded `'Course'`. In a range it shows `RANGE` in place of `DAY n` and a `TIME n` line (`ceil((timeTicks − tick) / 60)`, floored at 0) at a new `ui.timer` layout spot in both layouts. *Alternative:* run the range inside `CourseScene` with a mode. Rejected: the scene keys are part of the flow tests and dev hooks, and BonusRange is its own scene in the plan.
- **Range intro card.** `BonusRangeScene.create()` builds the ride (views drawn at distance 0) but holds the fixed step until START or Enter, showing `BONUS RANGE`, `after Day n` and `18 SECONDS` from the existing `bonusRange` layout entries (`next` becomes the START button). The UI overlay launches once the ride starts. Pause is ignored on the card.
- **Flow.** `runFlow.afterCourse(t)` → `BonusRange` while `result === null`, else `GameOver`. New `afterRange(t)` → `Tally` while `result === null`, else `GameOver` (Day 7). `tallyLines` adds `BONUS RANGE <points>` and `RANGE FINISH +<bonus> | NO` between CLEAN COURSE and RUN SCORE, labels in `FLOW.tally`; the Tally layout gets room for 5 lines. `tournamentFrom(data, seed)` also accepts `stage` from dev data so the e2e helper can open a range directly.
- **Dev keys.** In a range, T ends it as finished (`{...engine, finished: true, over: false, arrows: []}`, so it gets the bonus); G does nothing, since a range can't lose the run.
- **Bot and sim.** `autopilot(state, course, {pace = 'trot'} = {})` presses spur (on press edges) until the rider's pace reaches `pace`; the default keeps every existing course result identical. `rideState(start, course, options)` passes it through and, for a range, counts a crash and whether it finished. New `rideRange(day, seed)` rides a fresh range at Canter. `rideTournament` rides `endDay` → `startRange` → `endRange` with ranges at Canter. The report adds a block of per-range lines (finish %, crash %, accuracy %, points p10/median/p90) and the tick-cap error names `range` when it was one. The sim test runs 3 seeds and checks the new lines exist.
- **Rules version 6.** Run scores change (range points), and the Day 7 win moves. Recorded range fingerprints for Days 1–7 on the fixed seed join the course fingerprint test.

## Risks / Trade-offs

- [The bot may crash often in ranges because it reacts late to jumps at Canter] → the range has no moving obstacles and the segments keep jumps on clear routes. If the sim shows a range crash rate above about 50%, loosen the segments before shipping (a task), not the bot.
- [Splitting `buildCourse` could change course output] → the course fingerprint test for all 7 days and the determinism tests run before and after the split, unchanged.
- [A shared ride base touches the most-used scene] → existing course e2e tests cover it. The split is a move-only first step, committed with the e2e suite green, before any range code.
- [18 s might be too tight or too loose] → it is a starting value. The length/time test keeps Trot-fails / Canter-finishes true whatever SS-18 picks.
- [Course states without `range` and range states with it are two shapes] → JSDoc marks `range` optional; only `step`, the tournament and the range scene read it.

## Migration Plan

No saved data exists yet (records come in SS-14), so nothing migrates. `rulesVersion` 6 marks the change for any score compared later.

## Open Questions

- Should the range's points count toward the course tally's accuracy in SS-14, or stay a separate line? Left to SS-14; the day record keeps them apart so either works.
