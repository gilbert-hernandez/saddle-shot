# Proposal

## Why

Vikunja: **SS-9**. Target version: **0.1.0** (the last M1 Core ticket, so it bumps the minor). SS-3 to SS-8 built every piece of a course (riding, obstacles, the bow, scoring, the view and keyboard), but a course never ends: the engine has no finish line, so the world scrolls on past the last segment forever, and the only ways out are the dev-only T and G keys or losing every horseshoe. The HUD shows stub values next to the real ones, and the end screen always says `SCORE 0`. This ticket turns the pieces into a game someone can play from the title screen to a score and back again, which is what M2 (the crowd, the tournament, the real flow) builds on.

## What Changes

- **Finish line in the engine.** A course now ends: when the rider's distance reaches the end of the course, the run is **finished**, a `finished` event fires, and from then on the run behaves like one that is over (no input, no scrolling, no crashes or pickups) while arrows already in flight still land and score. Once nothing is left in flight, every target that was neither hit nor missed is reported missed, so every target ends up hit or missed. `rulesVersion` rises to **2**, because runs now end and that changes scores and bot behavior. The recorded engine fingerprint is updated; course fingerprints don't change.
- **Finish line on screen.** A finish banner is drawn across the trail at the course's end, from a new `tile_finish` manifest entry (SS-25).
- **End of a course.** Finishing a course, or losing the last horseshoe, waits a moment for the last arrows and the crash to play out, then opens the end screen with the run's real score. The heading says **COURSE COMPLETE** or **GAME OVER**. **PLAY AGAIN** (or Enter) starts a fresh Day 1 with a new seed; **TITLE** goes back to the title screen.
- **Minimal HUD.** The UI overlay shows real values for score, arrows, horseshoes and **pace** (new). The stub crowd text is removed until SS-10 brings the crowd.
- **A fixed seed for testing.** In dev builds, `?seed=<n>` in the page URL fixes the course seed, so browser tests and recordings ride a known course. Production ignores it.
- **Tests:** engine tests for the finish (the event, freezing, arrows landing after it, leftover targets reported missed, determinism); a whole-course Node test that rides Day 1 for several seeds with a simple scripted autopilot and checks that obstacles, targets, the bow, the quiver, pickups and horseshoes all work together and that the course takes 60–120 s at Trot; a Playwright test that plays a scripted Day 1 run on a fixed seed to the end screen and checks the score shown matches the engine, then PLAY AGAIN; and one that loses the last horseshoe and lands on GAME OVER.
- **Recording:** `npm run record` now plays Day 1 from the title screen to the end screen on a fixed seed. The video is attached to SS-9.

## Non-goals

- No tournament (Days 2–7 in a run, carrying horseshoes over, the clean-course bonus): SS-12. Finishing Day 1 doesn't lead to Day 2; the dev T key still walks the stub tournament.
- No crowd meter, multiplier or penalty object effects: SS-10.
- No real tally, breakdown, personal bests or run records: SS-14. The end screen shows the score only.
- No real HUD art, popups beyond the existing `+N`, course intro rules hint, or pause-on-blur: SS-15.
- No touch controls: SS-16. No balancing of course length or difficulty: SS-18 (see design for how 60–120 s is measured).
- No headless `npm run sim` bot: SS-12. The autopilot here is a test helper only.

## Capabilities

### New Capabilities
- `game-flow`: playing one course from the title screen to the end screen and back: leaving a finished or lost course, the end screen with the score, play again, and the dev-only fixed seed.
- `hud`: what the course overlay shows (score, arrows, horseshoes, pace) and that it follows the engine state.

### Modified Capabilities
- `core-engine`: adds the course finish (the finished state and event, what stops and what keeps going after it).
- `targets`: missed targets are also reported once a finished course has no arrows left in flight.
- `bow`: the "after the run" rule covers a finished course as well as one that is over.
- `course-view`: adds the finish line drawn across the trail.
- `browser-testing`: scene-flow coverage includes a scripted run to the end screen and losing the last horseshoe; the recording plays a whole course.

## Impact

- Changed engine: `src/core/engine.js` (`finished` state, `finished` event, end-of-course misses), `src/core/targets.js` (leftover targets helper), `src/config/rules.js` (`RULES_VERSION` 2), `tests/core/script.js` (new recorded fingerprint), engine and targets tests.
- Changed scenes: `src/scenes/CourseScene.js` (leave on finish or out of horseshoes, `?seed=`), `src/scenes/GameOverScene.js` (score, heading, PLAY AGAIN), `src/scenes/UIScene.js` (pace, no crowd stub), `src/view/GroundView.js` or `ObjectsView.js` (finish banner), `src/config/flow.js`, `src/config/layout.js`.
- Assets: `tile_finish` in `src/assets/manifest.js` and `ASSETS.md`.
- Tests and scripts: `tests/core/playthrough.test.js` (new), `e2e/playthrough.spec.js` (new), `e2e/support.js`, `e2e/flow.spec.js`, `scripts/record.js`.
- README (finish, end screen, `?seed=`), `package.json` 0.1.0, CHANGELOG. No new dependencies.
