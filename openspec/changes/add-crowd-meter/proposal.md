# Proposal

## Why

Vikunja: **SS-10**. Target version: **0.1.1** (the first M2 Tournament ticket, so a patch bump). SS-9 made one course playable from start to finish, but scoring is still only rings × pace: nothing rewards a run of accurate shots, and the spectators, heralds and royal banners that the course builder already puts on the verges are only scenery, because arrows pass straight through them. The Crowd is the game's signature mechanic. It makes accuracy pay off over a whole course, makes a sloppy shot near the crowd cost something, and gives a reward to aim for (the Royal Volley).

## What Changes

- **Crowd meter in the engine.** The run state gains a crowd meter (0 up to a configured full value), a Royal Volley flag and the run's peak multiplier. Each **inner-ring hit** (ring 5 or better by default) adds one to the meter. The meter sets a **×1 → ×5 crowd multiplier** in configured steps (by default ×1 at 0–2, ×2 at 3–5, ×3 at 6–8, ×4 at 9–11, ×5 at 12, which is full). Hits in the outer rings leave the meter as it is.
- **Drops.** A crash and hitting a penalty object each drop the meter. A missed target leaves it alone, since the game is hard enough already. Each drop amount comes from `RULES.crowd`. The meter never goes below 0.
- **Crowd multiplier on points.** A hit scores ring points plus any dead-center bonus, times the pace multiplier (rounded down, as today), times the crowd multiplier. Like the pace, the crowd multiplier is taken **when the arrow is released**, so a level change while it flies doesn't change its points.
- **Penalty objects.** An arrow that lands on a spectator, herald or royal banner, and not on a target, costs that kind's points (the score never goes below 0) and drops the meter by that kind's amount (by default the banner empties it). Each kind has a hit radius in `RULES.crowd.penalties`. The objects are already placed near targets by the existing segments; this ticket gives them an effect. A target under the landing spot wins over a penalty object.
- **Royal Volley.** When the meter reaches full, a Royal Volley is called. The next arrow released fires **three arrows in a spread**: the aimed one, plus one landing a configured distance ahead of it and one the same distance behind. The volley uses one arrow from the quiver. Firing it lowers the meter to a configured value (×3 by default), so the crowd has to be won back for the next volley. Once called, the volley stays ready until it is fired, even if the meter drops.
- **Events.** New `crowdChanged` (from, to, multiplier, reason), `volleyReady` and `penaltyHit` (kind, tile, points lost). `fired` reports whether it was a volley, and `targetHit` reports the crowd multiplier it scored with.
- **`rulesVersion` rises to 3**, because scores change. The recorded engine fingerprint is updated. Course fingerprints don't change.
- **HUD and view.** The HUD shows `CROWD ×n`, a crowd meter bar (the `ui_crowd_frame` / `ui_crowd_fill` placeholders, filled to the meter), and `ROYAL VOLLEY` while one is ready. A penalty hit floats `-N` in red above the object. A called volley plays the `fx_volley` flourish over the rider and floats `ROYAL VOLLEY!`.
- **Tests:** unit tests for build-up, multiplier steps, each drop, penalty hits, release-time multipliers, the Royal Volley (three arrows, one quiver arrow, spread, meter afterwards, stays ready through a drop) and determinism with crowd state; the whole-course Node test also accounts for penalties; a Playwright test that fills the meter through the dev hook, sees the HUD change, fires a Royal Volley and sees three arrows land.

## Non-goals

- No special targets (pennants, swinging, cart-mounted, rider-carried): SS-11.
- No new segments or changes to where penalty objects are placed, and no more of them on later days: SS-12 and SS-18. Placement is already checked by the course rules.
- No tally lines for crowd peak or penalties: SS-14 (the state records the peak so SS-14 can show it). The Tally scene's stub lines stay.
- No real crowd art, cheering animations, crowd sounds or final HUD layout: SS-24, SS-27, SS-19 and SS-15.
- No balancing of meter sizes, drops or penalty costs beyond sensible starting values: SS-18. All of them live in `RULES.crowd`.
- No touch controls: SS-16.

## Capabilities

### New Capabilities
- `crowd`: the crowd meter, its multiplier, what builds and drops it, penalty objects and the Royal Volley, all as deterministic engine rules.

### Modified Capabilities
- `targets`: a hit's points also take the crowd multiplier at release; the running score loses penalty points and never goes below 0.
- `bow`: a release during a Royal Volley fires three arrows for one from the quiver.
- `core-engine`: new events (`crowdChanged`, `volleyReady`, `penaltyHit`) and new fields on `fired` and `targetHit`.
- `hud`: shows the crowd multiplier, the meter and a ready Royal Volley.
- `course-view`: floats penalty points and the Royal Volley flourish.

## Impact

- Engine: new `src/core/crowd.js` (meter, multiplier, drops, penalty lookup, volley arrows), `src/core/engine.js` (crowd state, drops on crash and penalty, multiplier at release, events), `src/core/bow.js` (arrows carry the crowd multiplier; volley release), `src/core/targets.js` (`hitPoints` takes the crowd multiplier), `src/config/rules.js` (`RULES.crowd`, `RULES_VERSION` 3), `tests/core/script.js` (new fingerprint).
- Tests: new `tests/core/crowd.test.js`, updates to `bow`, `targets`, `engine`, `finish`, `determinism` and `playthrough` tests; new `e2e/crowd.spec.js`, small updates to `e2e/support.js`.
- Scenes and view: `src/scenes/UIScene.js` (crowd text, meter, volley), `src/view/PopupsView.js` (penalty and volley popups), `src/view/RiderView.js` or a small new view piece for `fx_volley`, `src/config/layout.js` (crowd positions), `src/config/view.js`.
- README (crowd section), `package.json` 0.1.1, CHANGELOG. No new assets (the manifest already has the crowd meter, penalty objects and `fx_volley`). No new dependencies.
