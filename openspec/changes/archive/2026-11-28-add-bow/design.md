# Design

## Context

See proposal.md for why. The engine (`src/core/engine.js`) is `createState(seed, day)` / `step(state, input, course?)` over plain integer state `{rulesVersion, seed, day, tick, rng, held, horseshoes, over, rider, world}`. Positions are sub-pixels (1/256 px): the rider's `x` is measured from the playfield's left edge, and `world.distance` is how far along the course it is. Course row `r` reaches the rider at `distance = r × 32 × SUB`. The run RNG (`state.rng`, mulberry32 via `nextInt`) exists but nothing draws from it yet. `INPUT.DRAW_LEFT` (16) and `DRAW_RIGHT` (32) are defined and ignored. `pressed(prev, now, bit)` gives press edges. `obstacles.js` has `nearby()` (binary search ±`lookRows`), `riderBox()`, `overlaps()` and `touching()`, which keeps only `category === 'obstacle'`. Arrow bundles (`a`, kind `arrowBundle`, category `pickup`) are placed on the trail from Day 1. The manifest already has placeholders for `arrow_flight`, `arrow_stuck`, `arrow_bundle`, `rider_archer_draw_{left,right}`, `ui_draw_frame`, `ui_draw_fill` and `ui_icon_arrow`. The shared determinism script (`tests/core/script.js`) already holds Draw Left for 70 ticks and Draw Right for 45, and `inputScript(false)` strips them for the "draw bits reserved" test. The UI scene shows a stub `QUIVER 12`.

Playfield geometry that sets the ranges: 352 px wide, trail from 128 to 224 px, the rider's center between 138 and 214 px. Verge tile centers are 16–112 px on the left and 240–336 px on the right, so a shot to the nearest verge tile from the near lane is about 30 px, and to the far edge from the far lane about 200 px.

## Goals / Non-Goals

**Goals:** a bow that is pure engine rules and replays exactly, wobble included; landing spots that SS-7 and SS-10 can test against without changing the bow; a state shape that holds several arrows for the Royal Volley.

**Non-Goals:** what an arrow hits (SS-7, SS-10), balance (SS-18), real rendering and input (SS-8, SS-16).

## Decisions

- **New state fields:** `quiver` (arrows left), `bow: {side, draw, reload}` (`side` −1 left, 0 idle, +1 right; `draw` ticks held; `reload` ticks left), `arrows` (in flight, oldest first) and `picked` (keys of collected bundles, sorted). All integers or arrays of integers. `bow` lives at the top of the state, not in `rider`, because `respawnRider` rebuilds the rider and the bow has its own crash rule.
- **An arrow is its endpoints, not a velocity.** At release the engine works out where the arrow will land and stores `{side, fromX, fromY, toX, toY, age, flight}`. `arrowPosition(arrow)` interpolates in integers (`from + (to − from) × age / flight`) for the scene. *Why:* the landing spot is exact and known at release, so there is no per-tick rounding drift, tests can assert landing spots directly, and SS-7 only needs the landing. *Alternative:* integrate `x += vx, y += vy` per tick. Rejected: same result with more state and rounding to reason about.
- **Range:** with `s = min(draw, fullDrawTicks)`, `range = minRange + (maxRange − minRange) × (s − minDrawTicks) / (fullDrawTicks − minDrawTicks)` px, floored, in sub-px. Linear is easy to learn and to tune.
- **Flight and drift:** sideways speed is fixed (`arrowSpeed`), so `flight = max(1, ceil(|toX − fromX| / arrowSpeed))` depends only on the sideways distance. `toY = fromY + rider.speed × flight` with the speed at release, so pace changes in flight don't move the arrow. The launch point is the rider's `(x, distance)` after this tick's scroll. The rider's sideways speed is not added: leading is about forward speed, and adding `vx` would make the same draw land differently depending on steering, which reads as random.
- **Wobble:** while `draw > fullDrawTicks`, `amp = min(wobble.max, floor((draw − fullDrawTicks) × wobble.num / wobble.den))` px. At release, if `amp > 0`, two draws from `state.rng`: `dx = nextInt(rng, 2·ampSub + 1) − ampSub` added to `toX`, then `dy` the same added to `toY` (sub-px, `ampSub = amp × SUB`, at most 12,289 values). If `amp === 0` nothing is drawn. `draw` stops counting at `fullDrawTicks + wobble.max × wobble.den` so it stays bounded. The scene shakes the draw meter by `amp`; the state exposes `draw`, so the scene computes the same number with an exported `wobbleAmount(draw)`. *Alternative:* a wobble that oscillates over time and is sampled at release. Rejected for now: it would let players learn to time the swing, which is a design choice for SS-18, and the seeded draw is simpler to prove fair.
- **When a draw starts:** exactly one draw bit is held, the bow is idle, the quiver isn't empty, no crash, run not over, and either that bit was just pressed or the reload ended this tick. The second condition makes "held through reload" work without letting a bit held through a crash or an empty quiver start a draw by itself: after those the player presses again. Both bits pressed on one tick start nothing (like steering). While drawing, only the drawing side's bit matters.
- **Release:** the tick the drawing side's bit is off. If `draw ≥ minDrawTicks`, fire: build the arrow, `quiver − 1`, `reload = reloadTicks`, emit `fired`. Otherwise emit `drawCancelled`. Either way the bow goes idle.
- **Dry draw:** a press edge of either draw bit with an empty quiver, while idle, not reloading, not crashing and not over, emits `dryDraw` with that side.
- **Pickups:** `touchingPickups(objects, x, distance)` in `obstacles.js`, beside `touching()`, returns the pickups the rider's box overlaps (box in `RULES.pickups.arrowBundle.box`). A bundle's key is `row × columns + col`, unique because no two objects share a tile. If the key isn't in `picked` and `quiver < max`, collect it: `quiver = min(max, quiver + arrows)`, insert the key, emit `pickedUp`. On the ground or in the air; skipped during a crash. *Alternative:* key by index in `course.objects`. Rejected: an index moves if the course ever gains an object, a tile key doesn't.
- **Step order** (one tick):
  1. **Arrows** advance first, every tick, even during a crash or after the run is over: `age + 1`, and those reaching `flight` land, emit `arrowLanded {x, y, side, offField}` and leave the list. Arrows fired this tick are added later, so they don't advance on their release tick and land exactly `flight` ticks later.
  2. **Reload** counts down (also during a crash; it's a timer).
  3. Crash branch as before. On the first crash tick and through the crash, the bow is idle; a draw in progress is cancelled with `drawCancelled`. Return.
  4. Over: return.
  5. Pace → easing → steering → jump → scroll → mud → collisions, as before. A crash this tick cancels the draw and returns.
  6. **Pickups**, then **bow** (start, hold, release, dry draw), at the new position and speed.
- **`offField`:** `toX < 0 || toX ≥ columns × tile × SUB`. The arrow still lands and is reported, so the scene can show it fly off and SS-14 can count it as a miss.
- **Config, starting values** (rules, because they decide where arrows land):
  - `RULES.bow = {minDrawTicks: 6, fullDrawTicks: 40, reloadTicks: 18, minRange: 40, maxRange: 200, arrowSpeed: 1536, wobble: {num: 1, den: 3, max: 24}}`. Ranges in px, `arrowSpeed` in sub-px per tick (6 px/tick, so the longest flight is 34 ticks, about 0.6 s).
  - `RULES.quiver = {start: 12, max: 12}`.
  - `RULES.pickups = {arrowBundle: {arrows: 6, box: {halfWidth: 8, bottom: 8, top: 24}}}` (the 16 px bundle centered in its tile).
  - What these give: a full-draw shot leads by 51 px (1.6 rows) at Trot and 102 px (3.2 rows) at Gallop.
- **Target spacing stays at 3 rows.** At Gallop 3 rows pass in 32 ticks. A shot from the middle lane to the inner verge column (64 px) needs about 11 ticks of draw, plus 18 of reload, so 29 ticks: back-to-back inner targets are possible even at Gallop. Outer targets need a longer draw, so the rider has to slow down or pick one. That trade-off is the game; SS-18 tunes it.
- **Events:** `drawStarted {side}`, `fired {side, range, quiver}`, `drawCancelled {side}`, `dryDraw {side}`, `arrowLanded {x, y, side, offField}`, `pickedUp {kind, quiver}`, with `side` as `'left' | 'right'` and `tick` as for every event.
- **Purity:** `bow.js` imports only rules, `./rng.js` and `./input.js`. Integer math only (`ceil` written as floor of `(a + b − 1) / b`, since lint allows only `abs/floor/imul/max/min`).
- **Determinism script:** unchanged input, new `SCRIPT_FINGERPRINT` (its 70-tick Draw Left overholds, so the run RNG is used). The "draw bits reserved" test becomes "draw bits act": the script with and without draw bits ends with different quivers.
- **Scene hookup (temporary):** Q and E map to `DRAW_LEFT` and `DRAW_RIGHT`. While drawing, the rider shows the matching `rider_archer_draw_*` frame by strength, and a draw meter (`ui_draw_frame` / `ui_draw_fill`, cropped by strength) sits above the rider, shaking by `wobbleAmount`. Arrows in flight use `arrow_flight` at `arrowPosition`, raised by a small parabolic arc in the scene and rotated toward their side. On `arrowLanded` a pooled `arrow_stuck` sprite (at most 48, oldest reused) is left at the spot and scrolls with the world. Collected bundles are hidden by key. `UIScene` reads `quiver` from the engine. On `dryDraw` the quiver text flashes `EMPTY`. The CourseScene starts reading `step()` events, which it ignored before.

## Risks / Trade-offs

- [The first use of the run RNG means any future change to the order of draws changes runs] → Draws happen only at release and only when overheld, in a fixed order (`dx` then `dy`). Recorded fingerprints catch any change; later RNG users (SS-10 onward) must draw after the bow in the step.
- [Linear wobble from a uniform draw may feel too random or too gentle] → It's capped and visible on the meter before release. Shape and numbers are tuned in SS-18 without changing the spec.
- [A tap shorter than a tick, or a release on the same tick as the press, can't fire] → A release below `minDrawTicks` cancels and keeps the arrow by design. The scene's `tapped` bits keep a press visible for at least one tick, so the draw starts.
- [`picked` grows with every bundle collected] → A course has a few dozen bundles at most, so it stays small.
- [Landing only, no hits in flight] → Matches "arrows arc over the trail". A low flat shot through a spectator isn't a thing in this game.

## Migration Plan

None. Nothing stores run states yet. Tests that build states by hand get the new fields from `createState`.
