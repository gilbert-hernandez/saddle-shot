# Proposal

## Why

Vikunja: **SS-11**. Target version: **0.1.2** (patch bump). Every target on the course today is a still ring butt, so once the player has learned the lead for each pace, every shot is the same problem. The plan's later days call for "more moving targets", and the forward-drift aiming (arrows keep the horse's speed) only becomes interesting when the target is moving too. Special targets give the player shots that ask more and pay more, and give the day table a way to ramp up difficulty beyond adding more obstacles.

## What Changes

- **Four new target kinds**, each with its own symbol in the segment legend (capital letters, like `T`):
  - **Pennant** (`P`): a still, small target (8 px radius) that is **worth more per ring**: each ring scores `value` times its number (2 by default), so ring 10 is 20 before the multipliers.
  - **Swinging** (`S`): a target hanging from a post that swings **along the course** (toward and away from the rider) around its tile center, on a fixed period, with a **seeded phase** so two swinging targets in one course don't move in step.
  - **Cart-mounted** (`C`, two rows): a target on a cart that rolls **back and forth along its verge column** over a set stretch at a steady speed, also with a seeded phase.
  - **Rider-carried** (`R`): a rival rider on the verge carrying a target. It waits until the rider comes close, then rides up the verge more slowly than the rider (so the player catches it up and passes it), like the rival obstacle but harmless. **Days 5–7 only.**
- **Scoring at the moment of impact.** A moving target is scored by the arrow's distance to the target's center **where the target is on the landing tick**, using the same rings, dead-center bonus, pace and crowd rules as today. Target positions are pure functions of the course, the tick and the rider's distance, so replays stay exact.
- **Kind values.** Every target kind gets a `value` in `RULES.targets.kinds` (1 for the existing butts and the moving targets, 2 for pennants). `targetHit.base` becomes `ring × value` plus any dead-center bonus.
- **Missed targets for moving kinds.** Each kind's miss distance is set so that no arrow can reach the target once it is reported missed, taking its movement into account (the swing and cart stretch, and the carrier's forward ride).
- **Course building.** The legend marks swinging, cart and carried targets as moving targets. The builder gives each swinging and cart target a phase, drawn from the course generator **after** the existing direction draws, so courses without special targets are built exactly as before. The course checks make sure a cart's stretch and a carrier's ride stay inside their segment and cross no other object in their column.
- **New segments and day table.** Four new segments (`pennant-lists`, `swing-posts`, `cart-verge`, `carrier-ride`). Pennants join from Day 2, swinging targets from Day 3, carts from Day 4 and carriers from Day 5, through each day's `kinds` and pool. Day 1 is unchanged.
- **View.** Special targets are drawn from the existing manifest keys (`target_pennant`, `target_swing`, `target_cart`; the carrier is the `char_rival_gallop` sprite carrying `target_butt_small`). Moving targets follow the engine's positions, and their hit marks and popups move with them.
- **`rulesVersion` rises to 4**, because scores and the autopilot's behavior change. Course fingerprints for Days 2–7 are re-recorded; Day 1's stays the same.
- **Tests:** unit tests for each kind (pennant points, swing and cart positions over a period, carrier positions before, at and after meeting, scoring a moving target at impact, miss distances), course checks for the new kinds, the seeded phases and determinism; the whole-course autopilot leads moving targets; a Playwright test that hits a pennant and a moving target and sees the hit mark move with it.

## Non-goals

- No new art: the four target sprites (and the rival used for the carrier) are placeholders until SS-23 / SS-24. No new manifest entries or ASSETS.md changes.
- No difficulty ramp beyond adding the new kinds to the day table: the full 7-day ramp is SS-12, and balancing speeds, values and frequencies is SS-18. All the tunables live in `RULES.targets`.
- No breakable or one-hit targets (`target_break` stays unused), and no targets that hurt the score or the crowd when hit.
- No collisions with special targets: they sit on the verges, which the rider can't reach.
- No changes to how existing segments are written or where existing targets sit.
- No tally lines for special targets: SS-14.

## Capabilities

### New Capabilities
- `special-targets`: the pennant, swinging, cart-mounted and rider-carried targets: their values, how each moves, the seeded phase and scoring at the moment of impact.

### Modified Capabilities
- `targets`: ring targets include the special kinds; a hit's base points use the kind's value; misses use each kind's miss distance; hits on moving targets are found where the target is on the landing tick.
- `course-builder`: the legend gains the four kinds and marks the moving ones; the builder assigns phases; the checks cover stretches and rides; the day table brings each kind in on its day.
- `course-view`: draws special targets, moves moving ones, and keeps hit marks and popups on them.

## Impact

- Engine: `src/core/targets.js` (`targetCenter(object, clock)`, kind values, moving-target positions, per-kind miss lines, a short list of moving targets per course for lookups), `src/core/engine.js` (passes the clock to `targetAt` and the miss checks), `src/core/crowd.js` (`penaltyAt` keeps still centers), `src/core/course.js` (phases), `src/core/courseCheck.js` (stretch and ride checks), `src/config/rules.js` (new kinds, `swing`, `cart`, `carried`, `RULES_VERSION` 4).
- Data: `src/courses/legend.js` (four symbols, a new `moves` value per moving target), `src/courses/segments.js` (four segments), `src/courses/days.js` (kinds and pools).
- Tests: new `tests/core/specialTargets.test.js`; updates to `targets`, `courseCheck`, `course` (fingerprints), `segments`, `determinism`, `playthrough` tests and `tests/core/autopilot.js`; new `e2e/special-targets.spec.js`, small updates to `e2e/support.js` and `e2e/playthrough.spec.js`.
- View: `src/view/ObjectsView.js` (art and motion for the new kinds, the carrier pair), `src/view/ArrowsView.js` (hit marks on moving targets), `src/view/PopupsView.js` (popups above a target's current position), `src/config/view.js`.
- README (legend table and a "Special targets" section), `package.json` 0.1.2, CHANGELOG. No new dependencies.
