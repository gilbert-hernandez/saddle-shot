# Proposal

## Why

Vikunja: **SS-7**. Target version: **0.0.7**. Arrows now fly and land (SS-6), but nothing checks what they land on, so the game has no score. Distance scoring is the "how close to the bullseye" heart of the game, and the crowd meter (SS-10), special targets (SS-11), the course tally (SS-14, SS-15) and `npm run sim` (SS-14) all build on it. Like the rest of `src/core/`, scoring has to be pure integer engine rules so run records can be replayed and re-scored in Node.

## What Changes

- **Ring targets.** The large and small target butts SS-4 already places on the verges become scorable. Each is a circle centered in its tile, with a radius per kind from the rules config (16 px large, 12 px small, matching the art).
- **Distance scoring.** An arrow that lands on a target scores by its distance from the center: 10 evenly spaced rings worth 10 (inner) down to 1 (outer). An arrow exactly on a ring line scores the higher ring, as in archery. A landing inside a small **dead-center** core adds a configured bonus.
- **Misses.** An arrow that lands outside every target scores nothing. Penalty objects are not checked yet (SS-10).
- **Several arrows per target.** A target can be hit any number of times, and each hit scores. Each hit reports where it landed relative to the target's center, so the scene can leave a hit mark there.
- **Pace multiplier.** Points are multiplied by the pace at release: Trot ×1, Canter ×1.5, Gallop ×2 (rounded down), set in config. Arrows remember the pace they were fired at, so changing pace while an arrow is in flight doesn't change its score.
- **Missed targets.** A target that falls a configured number of rows behind the rider without being hit is reported once as missed. The distance is chosen so a missed target can never be hit afterwards, even after a crash puts the rider back.
- **Score in the state.** The run state gains a `score` and the sorted tile keys of the targets hit and missed, so replays and the fingerprint cover them.
- **Timing.** Arrows still land and score during a crash and after the run is over (the shot was taken before). Misses are only declared while the rider moves forward.
- **New events:** `targetHit` (target kind and tile, ring, dead-center flag, base and final points, landing spot and offset from center) and `targetMissed` (target kind and tile).
- **Temporary scene hookup** (SS-8 and SS-15 replace it): a hit-mark sprite where each arrow lands on a target, a floating `+N` (and `DEAD CENTER`) by the target, missed targets dimmed, and the UI scene's `SCORE` showing the engine's score.
- Unit tests for ring boundaries, dead-center, misses, pace multiplier, several hits on one target, missed-target timing across crashes, and a config check that a missed target is out of reach; a new recorded determinism fingerprint; an e2e test that scores a hit in the browser.

## Non-goals

- No crowd meter, streaks, penalty-object hits or Royal Volley (SS-10). A miss is reported so SS-10 can break the streak later.
- No pennants, swinging, cart-mounted or rider-carried targets (SS-11). Targets are still objects only; the scoring works from a center and radius so moving targets can plug in.
- No per-kind point values: large and small butts score the same rings, the small one is just harder to hit.
- No score breakdown, run records, personal bests or course tally (SS-14, SS-15). Only the running total is kept.
- No real target art, ring popups art or sound (SS-17, SS-19, SS-26), and no balance pass: radii, dead-center size, bonus, pace multipliers and miss distance are starting values, tuned in SS-18.
- `rulesVersion` stays 1: nothing is recorded or compared yet (run records come in SS-14). The engine's recorded fingerprint changes on purpose.

## Capabilities

### New Capabilities
- `targets`: target geometry, ring and dead-center scoring, misses, several hits per target, the pace multiplier, missed targets, and the running score.

### Modified Capabilities
- `core-engine`: the engine reports `targetHit` and `targetMissed`.
- `bow`: an arrow carries the pace it was fired at, and a landing that hits a target is scored.

## Impact

- New: `src/core/targets.js` (target center and radius, ring from distance, hit lookup, misses), `tests/core/targets.test.js`, `e2e/targets.spec.js`.
- Changed: `src/core/engine.js` (state fields `score`, `targetsHit`, `targetsMissed`; scoring after arrows land; misses after scrolling; events), `src/core/bow.js` (arrow `pace` field), `src/core/obstacles.js` (`pickupKey` renamed `tileKey`, used for targets too), `src/config/rules.js` (`targets`, `scoring`), `src/scenes/{CourseScene,UIScene}.js`, `tests/core/{engine,bow,pickups,determinism}.test.js` and `tests/core/script.js` (new fingerprint), README (engine events; new Targets section), `package.json` (0.0.7), CHANGELOG.
- No new dependencies. Course fingerprints don't change.
