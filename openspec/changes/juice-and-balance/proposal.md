# Proposal

## Why

Vikunja: **SS-18** (Juice & balance pass). Target version: **0.2.1** (patch bump). With david's art in (0.2.0), the game looks finished, but two things still feel unfinished:

- **Impacts have no weight.** A crash, a dead-center hit and a rising crowd play their sprites, and nothing else on screen reacts: the camera never moves, time never catches, arrows have no trail, and spectators cheer at the same pace whatever you do.
- **Every balance number is still a starting value.** The day table, collision boxes, crowd thresholds, the range bonus and the special targets are all marked "starting values; tuned in SS-18". The sim can't tune them yet, because its bot is a test rider, not a player. Baseline on 2026-12-05 (`npm run sim`, rules version 6, 100 seeds): it only trots, finishes Day 1 in 27% of seeds and Day 7 in 0%, and never wins a tournament. Its numbers say more about the bot's blind spots than about the days.
- **Bonus Ranges outweigh the courses.** In the same baseline a course scores a median of 23–52 points, but every range scores ~290, 200 of which is the flat finishing bonus. A run's score is mostly "did you canter through the ranges", not how well you rode.

## What Changes

- **Screen shake on a crash.** A short camera shake of the course view (not the HUD) when the rider crashes.
- **Hit-stop on a dead-center hit.** The ride freezes for a few frames when an arrow lands dead center, then carries on. The engine just runs those ticks a moment later, so scores, runs and replays don't change.
- **Arrow trails.** Each arrow in flight leaves a short fading streak behind it, drawn in code from the arrow's own path.
- **Crowd cheer.** When the crowd multiplier goes up a level, the spectators on screen cheer faster for about a second and the HUD crowd meter flashes. Uses the existing `char_spectator_cheer` strip and HUD art.
- **Reduced motion.** Shake and hit-stop are skipped while the browser reports `prefers-reduced-motion: reduce`. Trails and the cheer still play.
- **A balancing bot for the sim.** The sim gets a second, stronger bot ("player" skill) that looks further ahead, predicts moving obstacles and targets, rides at a given pace and gives up fewer shots. The whole-course tests keep the current test bot unchanged.
- **Course time in the sim.** The sim rides each day at that day's reference pace: Days 1–2 at a Trot, Days 3–7 at a Canter. It reports each day's median time in seconds.
- **Balance targets, checked by `npm run sim -- --check`.** With the balancing bot over 100 seeds:
  - Day 1 takes 60–75 s at a Trot and Day 7 100–120 s at a Canter, rising in between.
  - Day 1 finishes at least 90% of the time. Finish rates fall (or hold) day by day, and Day 7 finishes 20–50% of the time.
  - A finished range's median points are at most half the median score of the course before it.

  The check exits non-zero and names every target it misses.
- **Tuning.** The days, collision boxes, crowd, special targets and range numbers are tuned with the sim and playtests until the check passes and the game plays well:
  - Day table: lengths, pools, `maxBusyRun`, rival speeds.
  - Collision boxes: re-fit to david's art, so near misses read as fair.
  - Bow: draw timing and wobble.
  - Crowd: `innerRing`, `full`, `levelEvery` and penalties.
  - Special targets: swing, cart and carried.
  - Bonus Range: the time limit and the finishing bonus.

  The rider's frame rates (crash from 12 to 8 fps, as david designed) are tuned in playtests.
- **`rulesVersion` 6 → 7.** Tuned rules change scores and courses. The stored bot runs are recorded again, and the local high-score table starts a new mode for version 7, as every bump does.

## Non-goals

- **Dust at a gallop.** Dropped from SS-18 (decided 2026-12-05). The dust is drawn into david's gallop strips, and `ss_fx_dust` stays unused for now.
- New art, a settings menu or a motion toggle on screen. Reduced motion follows the browser setting only.
- Sound and music (SS-19). Deploying (SS-20). The extra art from SS-30/SS-31.
- New mechanics, objects, segment kinds or scoring rules. This change tunes existing numbers and adds no rules. New segments made only from existing kinds are allowed if the pools need them.
- Making the test bot smarter. Whole-course tests and the stored run records keep using it, so their behaviour stays put.
- Balancing for a specific player skill beyond the targets above. Playtests decide the feel; the sim keeps the numbers honest.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `course-view`: screen shake on a crash, hit-stop on a dead-center hit, arrow trails, a spectator cheer burst on a crowd level-up, and reduced motion for shake and hit-stop.
- `hud`: the crowd meter flashes when the crowd multiplier goes up a level.
- `simulation`: a balancing bot rides the days at each day's reference pace; the report adds course time; `--check` tests the balance targets.
- Tuned defaults that existing specs quote get deltas once the tuning settles, since the numbers aren't known yet. Today those are the range's 18 s limit and 200-point bonus (`bonus-range`) and the rival speeds (`course-builder`). The rules those specs state don't change.

## Impact

- **View:**
  - `src/view/RiderView.js` / `src/scenes/RideScene.js`: shake, and hit-stop in the tick loop.
  - `src/view/ArrowsView.js`: trails.
  - `src/view/ObjectsView.js`: cheer burst.
  - `src/scenes/UIScene.js`: meter flash.
  - A new `src/view/motion.js`: reduced-motion check.
  - New tunables in `VIEW.juice`.
- **Sim:**
  - `src/sim/autopilot.js` gets a `skill` option, with the default unchanged.
  - `src/sim/sim.js`: reference paces, time column, balance targets, `--check`.
  - `scripts/sim.js`.
  - Sim settings in a new `src/config/balance.js` (reference paces and targets). They are not rules, so changing them doesn't bump `rulesVersion`.
- **Rules data:** `src/config/rules.js`, `src/courses/days.js`, possibly `src/courses/segments.js` and the range table. `RULES_VERSION` becomes 7, and `replays/best.json` and `replays/lost.json` are recorded again with `npm run record`.
- **Tests:** unit tests for the bot skill option, the sim report and the check, plus motion and trail helpers. Browser tests for shake, hit-stop (waiting on engine ticks, not frames, as SS-17 learned), trails and the cheer. Existing scenario numbers that quote a tuned default are updated with the tuning.
- **Docs:** README (the `--check` flag), CHANGELOG, and the SS-18 ticket (the dust criterion is dropped, and it names this change).
