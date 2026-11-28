# Proposal

## Why

Vikunja: **SS-5**. Target version: **0.0.5**. SS-4 places obstacles on every course, but the rider still passes through them: nothing collides, mud doesn't slow anyone, and horseshoes are only three static icons in the HUD. Obstacles are the "dodge" half of the game, and the bow (SS-6), the crowd meter (SS-10, which a crash empties), the tournament (SS-12, lives and the clean-course bonus) and `npm run sim` (SS-14) all depend on crashes being real engine rules. Like everything else in `src/core/`, they have to be pure and deterministic so run records can be replayed. The ticket also adds the obstacle types that are still missing: squires, loose chickens and pigs, and rival riders who cut across the course.

## What Changes

- **The engine runs a course.** `createState(seed, day)` keeps the day and seed in the state, and the engine looks up the course from them with `buildCourse` (built once per day and seed and cached; the course isn't copied into the state). Collisions are checked every tick against the objects near the rider.
- **Hitboxes:** the rider and every obstacle kind get an integer hitbox (half-width, plus how far it reaches forward and back) in `RULES.obstacles`. A tick collides when the rider's box overlaps an obstacle's box.
- **Obstacle behaviour:**
  - hay, fence: jumpable. They crash the rider only when it's on the ground.
  - barrel, cart, **squire** (new, `q`): blocking. They crash the rider whether it's on the ground or in the air.
  - mud: no crash. While the rider is on the ground over mud, its forward speed is capped at a configured mud speed, and afterward it eases back to its pace's speed. Jumping over mud avoids it.
  - **loose chicken** (new, `k`, jumpable) and **loose pig** (new, `p`, blocking) run across the trail from one verge to the other.
  - **rival rider** (new, `r`, blocking) rides up the trail more slowly than the player and cuts one lane across before the player reaches it.
- **Moving objects are scripted and seeded.** Each one is written in a segment at the tile where the rider meets it. The course builder picks each one's direction (which side it comes from) with the course's seeded RNG. Its position is a pure function of the rider's distance along the course, so moving objects add nothing to the state, and the course checker knows ahead of time which tiles each one blocks.
- **Crashes:** a crash costs a horseshoe and starts a short crash state (no scrolling, input ignored). Then the rider restarts a configured number of rows back, at Trot, in the middle of its lane, with a short invulnerability that lasts until it's clear of every obstacle.
- **Horseshoes:** 3 at the start of a run. When the last one is lost, the run is over: the state records it, an `outOfHorseshoes` event is emitted, and further steps change nothing except the crash timer finishing. The game flow that reacts to this comes in SS-15.
- **New events:** `crashed` (the kind hit, horseshoes left), `respawned`, `enteredMud`, `outOfHorseshoes`.
- **Course checker:** the legend gains the four new symbols, each with which tiles it blocks around its meeting point. The passability search treats those tiles as blocking or jumpable. A segment is checked against both directions a moving object might come from, and a built course is checked against the directions it was actually given.
- **Content:** 5 new segments (chicken run, pig crossing, squire post, rival cut, rival gauntlet) and updated day pools: chickens from Day 1, squires and pigs from Day 2, rivals from Day 4. The recorded course fingerprints are updated.
- **Temporary scene hookup** (SS-8 replaces it): the Course scene draws moving objects where the engine puts them, plays the placeholder crash animation, flickers the rider while invulnerable, shows remaining horseshoes in the UI scene, and goes to Game Over once the last crash finishes.
- Unit tests for each obstacle type, crash and respawn, mud and horseshoes, plus a test that rides the real engine past each moving object in every lane to check that the course checker's blocked tiles match where crashes really happen. Also an e2e test that steers into an obstacle in the browser and sees a horseshoe lost.

## Non-goals

- No crowd meter penalty for crashes (SS-10), no score loss, no clean-course bonus or extra horseshoe (SS-12).
- No game-over flow beyond the temporary jump to the existing Game Over scene (SS-15). No continues.
- No arrow bundle pickups or quiver (SS-6). Pickups still do nothing when touched.
- Penalty objects (spectators, heralds, banners) don't collide with the rider. They sit on the verges and matter only to arrows (SS-10).
- No moving carts or cart-mounted targets (SS-11). Carts stay parked.
- No real art, crash juice, sound or camera shake (SS-8, SS-17 to SS-19), and no balancing: hitboxes, speeds and distances are starting values, tuned in SS-18.
- `rulesVersion` stays 1: nothing is scored or recorded yet. The engine's recorded fingerprint and the course fingerprints change on purpose.

## Capabilities

### New Capabilities
- `obstacles`: obstacle collision and its rules: hitboxes, jumpable vs blocking, mud, scripted moving obstacles, crashes, respawn and invulnerability, horseshoes and running out of them.

### Modified Capabilities
- `core-engine`: a run is created for a day and seed; scrolling stops during a crash and the rider moves back on respawn; new events.
- `course-builder`: new legend symbols for moving and new obstacles, built courses give each moving object a seeded direction, and the passability check accounts for the tiles moving objects block.

## Impact

- New: `src/core/obstacles.js` (hitboxes, moving object positions, collision lookup), `tests/core/obstacles.test.js`, `tests/core/crash.test.js`, `e2e/crash.spec.js`.
- Changed: `src/core/engine.js` (state fields, step order, events), `src/core/rider.js` (mud cap, crash and respawn helpers), `src/core/course.js` (cache, seeded directions), `src/core/courseCheck.js` (blocked-tile footprints), `src/courses/{legend,segments,days}.js`, `src/config/rules.js` (`obstacles`, `crash`, `horseshoes`, `mud`), `src/scenes/{CourseScene,UIScene}.js`, tests for engine and course fingerprints, README (course section: new symbols and moving objects), `package.json` (0.0.5), CHANGELOG.
- No new dependencies. The engine state gains fields, so its recorded fingerprint changes.
