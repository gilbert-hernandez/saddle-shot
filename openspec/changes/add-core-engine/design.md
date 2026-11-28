# Design

## Context

See proposal.md for why. Today `CourseScene` moves tile sprites by `stubScrollSpeed × delta` inside Phaser's `update`, and `src/config/course.js` holds the playfield geometry (32 px tiles, 11 columns, 3-tile trail, so the trail is columns 4–6, x 128–224 px). There is no `src/core/` yet, and `eslint.config.js` has a comment saying the purity rules arrive with it. Splat Attack (`~/SplatAttack/src/core/`) already has a working pattern: plain-JSON state, `createState(seed)` / `step(state, input)`, mulberry32 RNG kept in the state, events returned beside the state, and an ESLint block that keeps the core pure. This design follows it.

## Goals / Non-Goals

**Goals:** an engine API that later tickets extend without reshaping (obstacles, bow, targets and crowd add fields and events); exact repeatability; tunables in one pure file.

**Non-Goals:** rendering quality, the final input layer (keyboard, touch), and balance. The scene hookup exists only so the change can be seen working.

## Decisions

- **Units: 1/256 px ("sub-pixels") and ticks.** Every position is an integer in sub-pixels and every speed is sub-pixels per tick, so fractional speeds like 1.5 px/tick (384) stay integers. *Alternative:* whole pixels per tick; rejected because Trot/Canter/Gallop would then be forced to 1/2/3 px/tick with no room to tune.
- **Coordinates.** `rider.x` is the rider's center, measured from the playfield's left edge. `world.distance` is how far the rider has travelled in total. The scene converts both to screen pixels with `>> 8` (or `/ 256`), which it is free to do outside the core.
- **Trail clamp** (Gilbert, 2026-11-28): the rider's center stays within `[trailLeft + halfWidth, trailRight - halfWidth]`, with `halfWidth` in rules (starting value 10 px), so the horse's body never leaves the trail. Hitting a bound zeroes the sideways speed.
- **`src/config/rules.js` is the single source for the rules,** pure and import-free: tile size, columns, trail columns, rider half-width, the three pace speeds, pace easing per tick, steering acceleration, friction and top speed, jump ticks, jump height, cooldown ticks, catch-up cap, and `RULES_VERSION = 1`. `src/config/course.js` keeps its exports (`COURSE`, `trailColumnRange`) but takes tile, columns and trail from `RULES`, so the scenes and layout tests don't change. `stubScrollSpeed` is removed.
- **Starting values** (all to be tuned in SS-18): Trot 384, Canter 576, Gallop 768 sub-px/tick (90 / 135 / 180 px/s); pace easing 8 sub-px per tick per tick; steer acceleration 48, friction 64, top speed 512 sub-px/tick; jump 36 ticks airborne, peak height 16 px, 12-tick cooldown; catch-up cap 5 ticks per frame.
- **Modules:** `rng.js` (copied from Splat Attack: `seedRng`, `nextUint32`, `nextInt`), `input.js` (bit constants and `pressed(prev, now, bit)`), `rider.js` (steer, pace, jump as pure functions of rider state), `world.js` (scroll), `engine.js` (`createState`, `step`, `RULES_VERSION` re-export, `fingerprint`). Small files keep each later ticket's change local.
- **Input bits:** `STEER_LEFT 1, STEER_RIGHT 2, SPUR 4, REIN 8, DRAW_LEFT 16, DRAW_RIGHT 32, JUMP 64`. The state keeps the previous tick's mask (`held`) so spur, rein and jump fire on the press edge. A replay is therefore just the seed and one mask per tick, with no extra edge data. *Alternative:* the caller passes "pressed" flags; rejected because touch, keyboard and replays would each have to compute edges and could disagree.
- **`step` returns `{ state, events }` and never mutates its argument.** It builds a new state object (shallow copies of the parts it changes). Tests deep-freeze the input state to prove it. *Alternative:* mutate in place for speed; rejected for now, since immutability makes the determinism tests and later replay-diffing simple, and a 60 Hz rider is cheap. Revisit only if `npm run sim` is slow.
- **Order inside a tick:** read edges → pace change → ease speed → steer → jump timer → scroll → `tick + 1`. A fixed order keeps the results stable as rules are added; later tickets slot collisions and arrows in after scroll.
- **Jump height** is an integer parabola: `h = 4 · peak · t · (T − t) / T²` with `Math.floor`, which is exactly 0 at take-off and landing. The core stores `airTicks` and `cooldown`; height is computed from them (and stored, so the view only reads).
- **Fingerprint:** `fingerprint(state)` is a 32-bit FNV-1a hash over the state's JSON, pure integer math. A unit test records the value for seed 12345 and a fixed 3,600-tick input script (steering both ways, all paces, jumps, draw bits). The e2e test imports the engine through the Vite dev server (`page.evaluate(() => import('/src/core/engine.js'))`) and runs the same script in the browser, then compares it with the same expected value. The script lives in `tests/core/script.js`, a plain data module both sides import.
- **Fixed-step driver in `src/util/fixedStep.js`, outside the core:** keeps a leftover in "ms × 60" units, so 1000 of them make a tick and there's no fractional rounding drift: `leftover += delta × 60; ticks = floor(leftover / 1000)`, capped at the rules' catch-up cap, with any excess dropped. It is unit-tested on its own. It may use fractional input because it isn't engine code.
- **Lint purity rules copied from Splat Attack,** with the import allow-list narrowed to `./*.js` and `../config/rules.js`, and a rule that `rules.js` imports nothing. There is no `src/ai/` or `src/view/` yet, so those parts are left out.
- **Scene hookup (temporary, SS-8 replaces it):** `CourseScene` creates a state with a seed from `Date.now() >>> 0` (scene code, so the clock is fine), builds a mask each frame from A/D or ←/→, W/↑, S/↓ and Space (the keys SS-8 will keep), runs `fixedStep` ticks, and then draws: ground `tilePositionY` and the passing placeholders follow `world.distance`, the rider sprite's x follows `rider.x`, and while airborne the rider is raised and scaled up by height. In dev builds the scene label shows the pace, so the change can be checked without a HUD. The `T`/`G` debug keys and pause stay as they are; the engine doesn't tick while the scene is paused, and the leftover is reset on resume.

## Risks / Trade-offs

- [Integer-only rules feel coarse] → sub-pixels give 1/256 px resolution; every rate is in config for SS-18.
- [The purity lint blocks a legitimate need later, like a square root for distance scoring] → use integer forms (compare squared distances); add an allowed `Math` function only through a reviewed change to the lint list.
- [Immutable steps are slower than mutating] → negligible now; `npm run sim` in SS-12 is the first place it would show.
- [The temporary keyboard code overlaps SS-8] → kept small and in one method; SS-8 moves it to a proper input module.
- [The fingerprint changes whenever a rule changes] → expected: the test failure is the reminder to bump `rulesVersion` when scores or bot behavior change, and to update the recorded value on purpose.
