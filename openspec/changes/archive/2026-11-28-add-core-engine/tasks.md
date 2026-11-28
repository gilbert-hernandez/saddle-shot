# Tasks

## 1. Rules and purity lint

- [x] 1.1 Add `src/config/rules.js` (geometry, pace, steering, jump, catch-up cap, `RULES_VERSION = 1`, integers only, no imports); make `src/config/course.js` take tile, columns and trail from it and drop `stubScrollSpeed` (the stub scene keeps a local constant until 4.1); verify `npm run check` passes and `tests/layout.test.js` is unchanged
- [x] 1.2 Add the purity rules to `eslint.config.js` for `src/core/**` and `src/config/rules.js` (plus "rules.js imports nothing") and remove the "arrive in SS-3" comment; verify by temporarily adding `Math.random()`, `import Phaser from 'phaser'`, `Date.now()` and `1.5` to a core file, one at a time, that `npm run lint` fails each time, and that a scene using `Math.random()` still passes

## 2. Engine basics

- [x] 2.1 Add `src/core/rng.js` (mulberry32: `seedRng`, `nextUint32`, `nextInt`) with tests for a repeatable sequence, the range of `nextInt` and rejected seeds; verify `npm test`
- [x] 2.2 Add `src/core/input.js` (bit constants, `pressed` edge helper) and `src/core/engine.js` with `createState(seed)` (tick, rulesVersion, rng, held mask, rider, world) and a `step` that only advances the tick and the forced scroll at Trot; tests: integer-only state, input state untouched (deep-frozen), distance grows every tick with no input; verify `npm test`

## 3. Rider rules

- [x] 3.1 Add steering in `src/core/rider.js` (acceleration, friction, top speed, trail clamp, opposite keys cancel); tests for accelerating, letting go without reversing, clamping at both trail edges with zero sideways speed; verify `npm test`
- [x] 3.2 Add pace (edge-triggered spur/rein, Trot..Gallop bounds, speed easing) and the `paceChanged` event; tests for held spur acting once, spur twice to Gallop with the speed easing to the Gallop value, spur at Gallop and rein at Trot doing nothing, the world still scrolling; verify `npm test`
- [x] 3.3 Add jump (airborne ticks, integer height arc, cooldown, steer and pace still work in the air) and the `jumped`/`landed` events; tests for exact airborne length, height above zero mid-jump and zero on landing, presses ignored in the air and during cooldown, quiet ticks having no events; verify `npm test`
- [x] 3.4 Add `fingerprint(state)`, the shared input script `tests/core/script.js`, and the determinism tests: two 3,600-tick runs match at every tick, draw bits don't change the result, and the recorded fingerprint for seed 12345; verify `npm test` and `npm run coverage` shows `src/core/` fully covered by lines

## 4. Game hookup

- [x] 4.1 Add `src/util/fixedStep.js` with tests (mixed 8/16.7/33.3 ms frames give 60 ticks per second; a 2 s stall runs at most the cap and drops the rest); switch `CourseScene` to the engine (seeded run, temporary key mask, fixed ticks, ground, placeholders and rider drawn from state, jump raise/scale, pace in the dev scene label, leftover reset on resume); verify `npm run check` and the existing e2e specs still pass
- [x] 4.2 Add `e2e/engine.spec.js`: the browser runs the shared script and gets the recorded fingerprint; in a course, holding D moves the rider right and stops at the trail edge, and the ground keeps scrolling with no input; verify `npm run e2e` three times in a row without flakes
- [x] 4.3 Add an engine section to the README (units, input bits, `createState`/`step`/events, the purity rule, when to bump `rulesVersion` and update the fingerprint); verify the documented example matches the code
- [x] 4.4 Manual check: run `npm run dev`, open http://localhost:5177, start Day 1 and confirm that the ground scrolls with no input, A/D and ←/→ steer with a little acceleration and glide and stop at the trail edges (never on the verges), W/S step through Trot/Canter/Gallop (one step per press, speed visibly easing, the dev label shows the pace), Space jumps with a visible rise and fall and can't be repeated immediately, Esc pauses and resumes without a jump in position, and `T`/`G` still work; the console shows only the placeholder warning
- [x] 4.5 Bump `package.json` to 0.0.3 and add the dated CHANGELOG.md section naming SS-3; verify `npm run check` passes (changelog test included)
