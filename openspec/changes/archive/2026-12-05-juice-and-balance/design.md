# Design

## Context

See proposal.md for why. The relevant pieces as they stand at 0.2.0:

- **`RideScene.update`** advances the engine with `fixedStep.advance(delta)` and calls `step` once per tick. It records each tick's input mask and hands every event to the view pieces' `onEvent`. `CourseScene` and `BonusRangeScene` both extend it. Then `draw` sets `cameras.main.scrollY` from the rider every frame.
- **The HUD is a separate scene** (`UIScene`) with its own camera, so shaking the course camera leaves the HUD still.
- **The engine already emits what juice needs:** `crashed`, `targetHit` (with `deadCenter`), `crowdChanged` (`from`, `to`, `multiplier`), `fired` and `arrowLanded`. Arrows in the state carry `fromX/fromY`, `toX/toY`, `age` and `flight`.
- **Spectators** already loop `char_spectator_cheer` at `VIEW.objects.frameRate.spectator` (6 fps).
- **The sim** rides `autopilot` (the test bot) at Trot on courses and at Canter on ranges, and prints a fixed-width report. The test bot's comments call it "not a balancing bot". `tests/replays.test.js` stores two bot runs per rules version and fails when scores move without a bump.
- **Browser tests:** frames are slow under headless software WebGL. Tests must wait on engine ticks or events, never frame counts (from SS-17).

## Goals / Non-Goals

**Goals:**
- Juice that is drawing only. Scores, runs, recorded inputs and replays are identical with or without it, and with reduced motion on or off.
- A sim whose numbers describe the game rather than the bot, and a one-command check of the balance targets.
- Tuned values that live in config and the day table only, plus one `RULES_VERSION` bump for all of them.

**Non-Goals:**
- A juice framework. Each effect is a few lines in the view piece that owns its drawing.
- An "optimal" bot. The balancing bot should play like a careful human at a set pace, not min-max.

## Decisions

### 1. Hit-stop holds ticks; it never drops them

On a dead-center `targetHit`, `RideScene` sets `holdUntil = now + VIEW.juice.hitStopMs`. While `now < holdUntil`, `update` calls `fixedStep.advance(0)`, so no time accrues and no tick runs. The view still draws, so popups and effects keep animating. When the hold ends, ticks resume from the same engine tick, and the frozen wall time is simply not counted.

- **Determinism:** ticks are the unit of every rule, the range clock included, so nothing changes. Inputs are sampled per tick, so a key pressed during the hold applies on the first tick after it, as the spec says.
- **Pause:** a pause during a hold stores the remaining ms and restores it on resume. Scene timers already pause with the scene.

*Alternative: freeze only the drawing while the engine keeps ticking.* The picture would then jump ahead when the freeze ends, which looks like a stutter, not a hit. Rejected. *Alternative: slow motion (fractional ticks).* That adds complexity, and real hit-stop is a hard stop. Rejected.

### 2. Shake is a camera effect after the scroll

On `crashed`, `RideScene` calls `cameras.main.shake(VIEW.juice.shake.ms, VIEW.juice.shake.intensity)`. Phaser applies the shake as an offset on top of `scrollY`, so the per-frame scroll in `draw` and the shake don't fight. Only the course camera shakes; `UIScene` has its own.

*Alternative: offset the playfield container by hand.* That duplicates what Phaser already does correctly. Rejected.

### 3. Reduced motion is read live, in one place

A new `src/view/motion.js` exports `reducedMotion()`. It reads `matchMedia('(prefers-reduced-motion: reduce)')`, caches the result and updates it on the query's `change` event. Without a `matchMedia` (as in Node tests) it returns false. The shake and hit-stop each check it at the moment they would start. The same pattern as `touchDevice.js`, which takes an injectable `win` for tests.

Browser tests drive it with Playwright's `page.emulateMedia({ reducedMotion: 'reduce' })`.

### 4. Arrow trails from the arrow's own path

`ArrowsView` gets one shared `Graphics` per arrow sprite. Each frame it draws `VIEW.juice.trail.segments` short line segments back along the arrow's path, from its current drawn point to the point it was a few ticks earlier. Those points come from the same position function used for the arrow and its arc, at `age - k` and clamped to `age >= 0`, so the trail never reaches behind the release point. Alpha fades per segment. It is cleared when the arrow sprite is released.

*Alternative: a particle emitter.* It would be tied to wall time, so a hit-stop would leave it drifting, and it's harder to test. Rejected.

### 5. Cheer and meter flash from `crowdChanged`

- **Level-up:** a `crowdChanged` counts as a level-up when its `multiplier` is greater than the multiplier for `from` (`crowdLevel(from)`, the pure function in `src/core/crowd.js`). An event-carried `from`/`to` pair keeps it replayable and needs no extra state.
- **Spectators:** `ObjectsView` sets `timeScale` on the spectators' sprites to `VIEW.juice.cheer.rateScale` until `now + cheer.ms`. A spectator scrolled into view during a cheer joins it.
- **HUD flash:** `UIScene` tweens the crowd text and meter (a tint or alpha pulse) for `VIEW.juice.cheer.flashMs`. It isn't a movement, so it plays under reduced motion.

### 6. A balancing bot as a skill option on `autopilot`

`autopilot(state, course, { pace, skill = 'test', memory })`. With `skill: 'player'`, the bot keeps a plan in `memory`: a trail column to keep to, and whether to jump now. It checks the plan by **forecasting it with the engine itself**, stepping a copy of the state with only steering and jumping for a jump, its cooldown and a few ticks more. When the plan would crash, it tries the trail columns (nearest first), each without and with a jump, and takes the first that rides clear. Moving obstacles are exactly where the engine will have them. When nothing rides clear it waits in its column until the crash is a couple of ticks off, so it never jumps early just because an early jump "crashes later". It shoots with the test bot's code.

A forecast alone rides perfectly, which measures nothing. So it has a player's slips (`PLAYER`, calibrated in task 3.5):

- **Reaction time:** it looks at its plan only every `reactTicks`.
- **Late jumps:** a decided jump is pressed 0 to `jumpSlop` ticks late.
- **Lapses:** the first time it looks at a plan that would crash, `lapsePct` times in 100 it doesn't notice until its next look. Once it has noticed, it stays alert until a plan rides clear.
- **Split attention:** while it draws the bow it doesn't look at its plan unless it is already alert.

Slips come from a hash of the seed and tick, never the run's RNG, so rides stay reproducible and replayable.

Every `skill: 'test'` code path rides exactly as before (only refactored into shared `spur`/`shoot` helpers), so the whole-course tests, the stored runs and `npm run replays -- --generate` keep the same behaviour. A unit test pins this with the test bot's input hashes for two days and two seeds.

*Alternative: a separate `balancer.js`.* That would duplicate the target-leading and steering helpers. *Alternative: make the test bot smarter.* That would change the stored runs and every whole-course test for reasons unrelated to the rules. *Alternative: a rule-based look-ahead (scan rows, guess jump timing).* The first try missed jumps after landing and moving obstacles; forecasting with the engine is exact and simpler.

### 6a. Calibration (task 3.5, 2026-12-05)

Gilbert rode Day 1 at Trot on seeds 1–5 (rules version 6), then I searched the slips over seeds 1–20 for the closest match:

| Day 1 at Trot | Playtest (5 rides) | Bot, slips off | Bot, calibrated (20 seeds) |
|---|---|---|---|
| Finished | 40% (2 of 5) | 100% | 40% |
| Crashes per ride | 2.2 | 0 | 2.4 |
| Targets hit, finished rides | ~70% (29 and 32 of 44) | ~88% | 80% |

The settings are `reactTicks` 20 (a third of a second), `jumpSlop` 18, `lapsePct` 75 and `aimSlop` 1. One tick of `aimSlop` is coarse: 0 gives 88% of targets, 1 gives 80% and 2 gives 56%, so 1 is the closest. Five rides is a small sample from one player who is still learning the game, so recalibrate after more playtests. The one-tick aim step is the reason the "stronger than the test bot" scenario was replaced: a bot calibrated to a person rides Day 1 about as well as the test bot does.

This playtest also moved a target. Gilbert finished Day 1 40% of the time and found it "not too difficult", so the Day 1 finish target became 40–60% (from at least 90%) and Day 7's became 5–20% (from 20–50%), so the days still get harder (decided 2026-12-05).

### 7. Balance settings live outside the rules

A new `src/config/balance.js` holds `referencePace` per day (`['trot', 'trot', 'canter', 'canter', 'canter', 'canter', 'canter']`) and `targets` (the ranges in the spec). These describe how we measure, not how the game plays, so changing them doesn't bump `RULES_VERSION` and can't move a score.

`simulate` reads them; `checkBalance(report, targets)` is a pure function returning a list of misses (`Day 1 finish 85% (target ≥ 90%)`); `scripts/sim.js --check` prints them and exits 1.

- **Time:** a ride's time is `ticks / 60` for rides that finished. The median is taken over finished rides only, with a dash when there are none.
- **Range target:** compares range points to the course score of the same day, both medians from the same seeds.

### 8. What was tuned, and one rules bump

The plan was to tune in this order with `npm run sim -- --check`: collision boxes, then lengths for time, then pools, `maxBusyRun` and rival speeds for finish rates, then the bow, crowd and special targets in playtests, then the range time and bonus for the score share.

After the boxes, Gilbert stopped the tuning (2026-12-05): "Let's not worry about difficulty for now. I think it is fine." So only these shipped:

- **Boxes fitted to the art.** Measured over every frame of each strip, placed as `ObjectsView` places it, and set about 2 px inside. Hay, fence, mud, squire, pig and rival boxes reached past the art before. A new `tests/boxes.test.js` reads the PNGs and fails if any box reaches past its art again. This alone made obstacles a good deal more forgiving: the calibrated bot's Day 1 finish rate went from 38% to about 90%, and the test bot now wins its best tournament.
- **The crash animation at 8 fps.**

`RULES_VERSION` went to 7 for the boxes. `npm run replays -- --generate` re-recorded `replays/best.json` and `lost.json`; the script fingerprint and the test-bot pin were updated in the same commit. A trial of longer days (for the time targets) was reverted with the rest of the tuning.

## Risks / Trade-offs

- **[The balancing bot's skill decides the finish-rate targets]** A bot that is too good or too bad moves every finish rate. → Calibrate it once before tuning: in Day 1 playtests, a careful human and the bot should land within roughly 10 points of finish rate. Note the calibration in the CHANGELOG. Playtests have the last word on feel; the check keeps the numbers from drifting.
- **[Tuning breaks whole-course tests that rely on the test bot finishing]** Example: `tests/core/playthrough.test.js` expects that finishes happen across its seeds. → Those tests check the engine, not balance. If one depends on a specific outcome, change it to a fixed seed and course that still shows the behaviour, and note it in the task.
- **[Hit-stop delays input]** No ticks run during a hold, so a draw doesn't grow and a release lands on the first tick after it. A player may feel a release was late. → Keep the hold short (start at 80 ms, about 5 frames) and test it in playtests.
- **[High scores reset]** The local table keys scores by rules version, so 0.2.0 scores no longer show after the bump. → Expected with every bump. The CHANGELOG says so.
- **[The sim is slow]** 100 seeds × 7 days plus ranges and tournaments take about 2 minutes. → `--seeds 20` for quick loops, and the full check only before committing a tuning step. Not part of CI.

## Migration Plan

Nothing to migrate: run records from rules version 6 stay verifiable under 6, as the existing rules-version guard requires. Release as usual: ff-merge, `npm run release:check`, then tag `v0.2.1`.
