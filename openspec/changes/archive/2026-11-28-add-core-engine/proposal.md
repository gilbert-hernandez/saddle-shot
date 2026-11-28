# Proposal

## Why

Vikunja: **SS-3**. Target version: **0.0.3**. Every gameplay ticket after this one (course builder, obstacles, bow, scoring, crowd, tournament, replays, `npm run sim`) adds rules to an engine that doesn't exist yet. The course is still a visual stub driven by Phaser's frame time, so nothing about it is repeatable. Run records and the later leaderboard depend on the rule "same seed + same inputs = same run, in browsers and in Node", so the engine has to start out pure, integer-only and fixed-tick, and a lint rule has to keep it that way.

## What Changes

- New pure engine in `src/core/`: `createState(seed)` starts a run and `step(state, input)` advances it one 60 Hz tick, returning the new state and that tick's events. State is plain JSON with integers only.
- Seeded RNG (mulberry32, the same algorithm as Splat Attack) whose state lives in the run state.
- Per-tick **input mask**: steer left, steer right, spur, rein, draw left, draw right, jump. The same masks will later come from touch and replays. Draw bits are reserved and do nothing until SS-6.
- The world scrolls forward by itself at the current pace's speed; the rider never stops.
- Steering with acceleration, friction and a top speed, clamped to the **3-tile trail** (Gilbert's call, 2026-11-28: the verges are for targets).
- Pace: Trot / Canter / Gallop. Spur and rein each move one step per press, and the speed eases to the new pace.
- Jump: a short airborne window with a height arc, then a cooldown.
- Events for the scenes: `paceChanged`, `jumped`, `landed`.
- Rules tunables in a new pure `src/config/rules.js` (integers only, with `rulesVersion` 1). `src/config/course.js` takes its playfield geometry from it.
- ESLint purity rules for `src/core/` and `src/config/rules.js`: no Phaser or other outside imports, no browser or Node globals, no `Math.random`, no clock, integer literals only.
- A fixed-step driver outside the core turns frame time into whole ticks, with a catch-up cap.
- The stub Course scene runs on the engine: the ground scrolls by engine distance and the placeholder rider steers, changes pace and jumps from a temporary keyboard mapping, so the change can be checked in the browser.
- Unit tests for every rule, a determinism test (two runs with the same seed and inputs match exactly), and a golden fingerprint that a browser test checks too, which shows the browser and Node agree.

## Non-goals

- No obstacles, collisions, crashes, horseshoes, targets, arrows or scoring (SS-5 to SS-7). No course segments or day table (SS-4).
- No real Course rendering, camera, draw indicator or final key mapping (SS-8). The keyboard hookup here is temporary and minimal.
- No HUD changes, run records, replay files or `npm run sim` (SS-14, SS-12).
- No touch input (SS-16).
- No balancing: the speeds and timings are starting values, tuned in SS-18.

## Capabilities

### New Capabilities
- `core-engine`: the deterministic fixed-tick run state: seeded RNG, the input mask, forward scrolling, steering, pace, jump, events and the rules version.

### Modified Capabilities
- `code-quality`: adds a lint rule that keeps the engine pure.

## Impact

- New: `src/core/{rng,input,rider,world,engine}.js`, `src/config/rules.js`, `src/util/fixedStep.js`, `tests/core/*.test.js`, `tests/fixedStep.test.js`, `e2e/engine.spec.js`.
- Changed: `eslint.config.js` (purity rules), `src/config/course.js` and `src/config/index.js` (geometry from `rules.js`, the stub scroll speed removed), `src/scenes/CourseScene.js` (runs the engine), README (engine section), CHANGELOG, `package.json` (0.0.3).
- No new dependencies.
