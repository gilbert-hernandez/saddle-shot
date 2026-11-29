# Proposal

## Why

Vikunja: **SS-12**. Target version: **0.1.3** (patch bump). Today every course is a run of its own: finishing Day 1 opens the end screen, the dev-only walk through the stub Bonus Range and Tally starts each day with a fresh seed, 3 horseshoes and a score of 0, and nothing ties the days together. The game's run shape is a 7-day tournament, and score chasing only works once horseshoes, score and the seed carry from Day 1 to Day 7. This change turns the separate courses into one run, finishes the difficulty ramp the day table started (rival riders are the same speed on every day) and adds `npm run sim` so SS-18 can balance with numbers instead of guesses.

## What Changes

- **One run, seven days.** A run is a tournament of Day 1 to Day 7 on one **run seed**. Finishing a course goes on to the Bonus Range stub, then the Tally stub, then the next day's course intro. Finishing Day 7 wins the run; losing the last horseshoe on any day ends it. No continues.
- **What carries over between days:** horseshoes and the run score. Each day starts at Trot with a full quiver, an empty crowd meter and the day's score at 0; the run score is the sum of the day scores.
- **Clean-course bonus:** finishing a course with no crash gives **+1 horseshoe**, up to a cap (`RULES.horseshoes.max`, 5 by default).
- **Run seed decides everything.** Every day's course is built from the run seed (as now, mixed with the day), and each day's engine RNG starts from the run seed mixed with the day, so Day 1 is exactly as before and a whole tournament replays from its seed and inputs. In dev builds `?seed=` fixes the run seed, not each course's.
- **Difficulty ramp.** Rival riders get faster day by day: each day in the table gives a rival speed (Day 4 ½, Days 5–6 ⅗, Day 7 ⅔ of the rider's ground), stamped on each rival when the course is built. A day-table test checks the ramp over 200 seeds: each day is longer, with at least as many obstacles per 100 rows, moving targets and penalty objects per course, and at least as fast rivals, as the day before. Today's pools already pass apart from rival speed, so no pool changes are planned.
- **Collision window.** `RULES.obstacles.lookRows` rises from 4 to 6 so a faster rival is still found while it overlaps the rider; a test ties the window to the fastest rival in the day table. The course checks block a rival's tiles for the speed it was given.
- **Scenes.** Title and PLAY AGAIN start a new tournament with a new seed. The course intro, the course, the HUD, the Bonus Range and Tally stubs all read the tournament. The HUD shows the **run score** and up to the cap of horseshoes. The Tally stub's placeholder lines are replaced by three real ones: day score, clean course (`+1 HORSESHOE` or `NO`), run score. The end screen shows `GAME OVER` or `TOURNAMENT WON` with the run score; **BREAKING** (in-game only): the `COURSE COMPLETE` end screen goes away, because a finished course now leads to the next day. The dev end-course key ends the day as finished with its current score.
- **`npm run sim`:** a headless bot (the existing test autopilot, moved out of `tests/` so both share it) rides every day for many seeds in Node and prints, per day, the finish rate, crashes, accuracy and score spread (p10 / median / p90), and, for whole tournaments, how far runs get, the win rate and the final score spread. It fails if a run throws or never ends.
- **`rulesVersion` rises to 5**, because rival speeds and the later days' wobble draws change. Course fingerprints for Days 4–7 are re-recorded (rivals carry their speed); Days 1–3 stay the same.
- **Tests:** unit tests for the tournament (carry-over, clean bonus and cap, win, loss, determinism of a whole tournament), rival speed and the collision window, the ramp test, the sim's report on a few seeds; Playwright tests that finish Day 1 clean and see 4 horseshoes and the carried score on Day 2, lose on Day 2 and see the run score on GAME OVER, and walk all 7 days with the dev key to TOURNAMENT WON.

## Non-goals

- The Bonus Range itself (SS-13): its stub stays a single CONTINUE screen between the course and the tally, and adds nothing to the score.
- The tally breakdown, run records, replay verification and personal bests (SS-14). The tournament state is plain JSON so SS-14 can record it, but nothing is saved here.
- The real course intro, pause menu, victory screen art and HUD layout (SS-15), and touch controls (SS-16).
- Balancing (SS-18): `npm run sim` reports numbers; no lengths, pools, speeds or scores are tuned here beyond the rival speeds the ramp needs.
- A points bonus for a clean course: the bonus is the horseshoe.
- No smarter bot: the sim uses the same simple autopilot as the playthrough tests.

## Capabilities

### New Capabilities
- `tournament`: the 7-day run: the run seed, what carries between days, the clean-course horseshoe and its cap, how a run is won or lost.
- `simulation`: `npm run sim`, the headless bot report over many seeds.

### Modified Capabilities
- `core-engine`: a run starts with a given number of horseshoes; each day's RNG comes from the run seed and the day.
- `obstacles`: rival riders ride at their day's speed; the collision search covers the fastest rival.
- `course-builder`: the day table gives each day's rival speed and the days ramp up in difficulty; the checks use each rival's speed.
- `game-flow`: a finished course goes on to the next day; the end screen is GAME OVER or TOURNAMENT WON with the run score; the dev seed fixes the run seed.
- `hud`: shows the run score and up to the cap of horseshoes.
- `project-setup`: the dev walk through the days carries the tournament.
- `browser-testing`: flow coverage includes carrying a day over, losing mid-tournament and winning.

## Impact

- Engine: new `src/core/tournament.js` (`createTournament`, `startDay`, `endDay`); `src/core/engine.js` (`createState(seed, day, {horseshoes})`, day-mixed RNG); `src/core/obstacles.js` (rival speed from the object); `src/core/course.js` (stamps each rival's speed); `src/core/courseCheck.js` (rival tiles for its speed); `src/config/rules.js` (`horseshoes.max`, `lookRows` 6, `RULES_VERSION` 5).
- Data: `src/courses/days.js` (`rival` speed per day).
- Sim: new `src/sim/autopilot.js` (moved from `tests/core/autopilot.js`; `scripts/record.js` and the tests import it from there), `src/sim/sim.js`, `scripts/sim.js`, `npm run sim`.
- Scenes: `TitleScene`, `CourseIntroScene`, `CourseScene`, `UIScene`, `BonusRangeScene`, `TallyScene`, `GameOverScene`; `src/util/runFlow.js` (stub day-walking replaced by the tournament); `src/config/flow.js`, `src/config/layout.js` (horseshoe row, tally lines).
- Tests: new `tests/core/tournament.test.js`, `tests/sim.test.js`; updates to the `course`, `courseCheck`, `obstacles`, `segments`, `playthrough` and `determinism` tests and `tests/runFlow.test.js`; e2e `flow.spec.js`, `playthrough.spec.js`, `support.js`.
- README ("Tournament" and "Simulation" sections), `package.json` 0.1.3 and the `sim` script, CHANGELOG. No new dependencies.
