# Proposal

## Why

Vikunja: **SS-6**. Target version: **0.0.6**. The rider can steer, change pace, jump and crash, but can't shoot. The draw bits in the input mask have been reserved since SS-3 and still do nothing, and the arrow bundles SS-4 puts on the trail can't be picked up. The bow is the core skill of the game and the "shoot" half of it: target scoring (SS-7), the crowd meter and Royal Volley (SS-10), special targets (SS-11), the Bonus Range (SS-13) and `npm run sim` (SS-14) all need arrows that fly and land as engine rules. Like the rest of `src/core/`, the bow has to be pure and deterministic, including wobble, so run records can be replayed.

## What Changes

- **Draw & release.** Holding Draw Left or Draw Right (alone) pulls the bow on that side. Draw strength rises each tick to full; letting go fires. Holding both draw bits starts nothing, and once a draw has started the other side's bit is ignored. A release before a short minimum draw cancels it and keeps the arrow.
- **Range.** Draw strength sets how far the arrow flies sideways from the rider, from a configured minimum (just off the trail) at the shortest draw to a maximum (the far verge) at full draw.
- **Forward drift.** An arrow keeps the horse's forward speed at release, so it lands ahead of where it was fired by speed × flight time. The player has to lead targets, more at a gallop.
- **Wobble.** Holding past full draw makes the aim wobble, growing with the extra ticks up to a cap. At release the landing spot is shifted sideways and forward by amounts drawn from the run's seeded RNG, so replays match. A release at or before full draw has no wobble and draws no random numbers.
- **Reload.** After each shot a short reload time must pass before a new draw starts. Holding a draw bit through the reload starts the draw when it ends.
- **Quiver.** 12 arrows at the start of a run, at most 12. Each shot uses one. With an empty quiver a draw does nothing and a `dryDraw` event gives the scene something to show.
- **Arrow bundle pickups.** Riding over an arrow bundle adds a configured number of arrows, up to the cap. A collected bundle stays collected, even if a crash puts the rider back before it. With a full quiver the bundle is left where it is.
- **Arrows in flight and landing.** Arrows fly in the state until they land, then are removed with an `arrowLanded` event carrying where they landed (and whether that is off the playfield). Arrows arc over everything and only their landing spot counts; SS-7 and SS-10 check what an arrow lands on.
- **Crashes and the end of a run.** A crash cancels a draw in progress (the arrow is kept). Arrows already in flight keep flying and land during a crash or after the run is over. No draws start during a crash or once the run is over.
- **New events:** `drawStarted`, `fired`, `drawCancelled`, `dryDraw`, `arrowLanded`, `pickedUp`.
- **Target spacing** (`RULES.course.targetGapRows`, set to 3 in SS-4 "until draw time is known"): checked against the new draw times and kept at 3. Back-to-back targets on one side at a gallop are a deliberate pace trade-off, balanced in SS-18.
- **Temporary scene hookup** (SS-8 replaces it): Q / E draw left / right, a draw meter by the rider that shakes while wobbling, arrows drawn in flight with a small arc, stuck-arrow marks where they land, collected bundles hidden, the quiver count in the UI scene from the engine, and a brief `EMPTY` flash on a dry draw.
- Unit tests for draw, range, drift, wobble, reload, quiver, pickups and crash interaction; the shared determinism script (which already holds draw bits past full draw) gets a new recorded fingerprint; an e2e test that fires an arrow in the browser and sees the quiver drop.

## Non-goals

- No target hits, ring scoring, dead-center bonus or hit marks on targets (SS-7). Arrows land; nothing checks what they land on yet.
- No penalty-object hits, crowd meter or Royal Volley (SS-10). The arrow list is built to hold several arrows so the volley can use it later.
- No real keyboard layer, touch buttons, camera, art or sound (SS-8, SS-16, SS-17, SS-19). The key mapping and drawing are temporary.
- No balancing: draw times, ranges, arrow speed, wobble and bundle size are starting values, tuned in SS-18.
- The rider's sideways speed does not carry into the arrow, and steering, pace and jumping are not limited while drawing.
- `rulesVersion` stays 1: nothing is scored or recorded yet. The engine's recorded fingerprint changes on purpose.

## Capabilities

### New Capabilities
- `bow`: drawing, releasing and cancelling, range from draw strength, flight with forward drift, seeded wobble, reload, the quiver, arrow bundle pickups, arrows landing, and how the bow behaves during crashes and after the run is over.

### Modified Capabilities
- `core-engine`: the draw bits now act (the "draw bits reserved" rule goes away), and the engine reports the new bow events.

## Impact

- New: `src/core/bow.js` (draw, release, flight, wobble, landing), `tests/core/bow.test.js`, `tests/core/pickups.test.js`, `e2e/bow.spec.js`.
- Changed: `src/core/engine.js` (state fields `quiver`, `bow`, `arrows`, `picked`; step order; events), `src/core/obstacles.js` (pickups the rider touches), `src/core/input.js` (comment: draw bits no longer reserved), `src/config/rules.js` (`bow`, `quiver`, `pickups`), `src/scenes/{CourseScene,UIScene}.js`, `tests/core/{engine,determinism}.test.js` and `tests/core/script.js` (new fingerprint, the reserved-bits test replaced), README (engine section: draw bits, events; new bow section), `package.json` (0.0.6), CHANGELOG.
- No new dependencies. The engine state gains fields and the run RNG gets its first consumer, so the recorded fingerprint changes. Course fingerprints don't change.
