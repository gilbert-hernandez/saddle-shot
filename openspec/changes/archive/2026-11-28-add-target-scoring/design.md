# Design

## Context

See proposal.md for why. The engine (`src/core/engine.js`) is `createState(seed, day)` / `step(state, input, course?)` over plain integer state. Positions are sub-pixels (`SUB = 256`); course row `r` starts at `y = r × 32 × SUB`, and column `c`'s center is `columnCenter(c) = c × 32 × SUB + 16 × SUB` (`obstacles.js`). Each tick, `advanceArrows` runs first, before the crash and over branches, and emits `arrowLanded {side, x, y, offField}` for arrows reaching their flight time. An arrow is `{side, fromX, fromY, toX, toY, age, flight}`, fixed at release by `buildArrow`. The legend already has `targetLarge` (`T`) and `targetSmall` (`t`), category `target`, on the verges only, at least `targetGapRows` (3) apart per side. `nearby(objects, distance)` binary-searches objects within `lookRows` (4) rows of a distance. Collected bundles use `pickupKey(object) = row × columns + col` and a sorted `picked` list. The manifest has `target_butt_large` (32×32), `target_butt_small` (24×24) and `target_hitmark` (4×4), and ASSETS.md says rings are evenly spaced and centered in the frame "so the game can score by distance". `UIScene` shows a stub `SCORE 0`. `RULES.bow`: ranges 40–200 px, arrow speed 6 px/tick (longest flight 34 ticks), wobble up to 24 px; fastest pace 768 sub-px/tick; respawn 3 rows back, floored to a row.

## Goals / Non-Goals

**Goals:** scoring that is exact integer math and replays; a miss rule that never needs a "but it was already missed" exception; target geometry from a center and radius, so SS-11's moving targets only need a different center.

**Non-Goals:** the crowd and penalty objects (SS-10), special targets (SS-11), breakdowns and run records (SS-14), real HUD (SS-15), balance (SS-18).

## Decisions

- **Target geometry:** center `(columnCenter(col), row × TILE + TILE/2)`, the middle of its tile, matching the art (ring center at the frame center). Radius per kind in `RULES.targets`: `targetLarge: {radius: 16, deadCenter: 1}`, `targetSmall: {radius: 12, deadCenter: 1}` (px). A function `targetCenter(object)` wraps this so SS-11 can give moving targets a distance-dependent center like `objectPosition`.
- **Ring from squared distances, no square root.** With `d² = dx² + dy²` (sub-px) and `R` the radius in sub-px, the ring index from the center is the smallest `k` in 1..10 with `100 × d² ≤ (k × R)²`; points `= 11 − k`. No `k` (`100 × d² > (10R)²`, i.e. `d > R`) is a miss. Dead center when `d² ≤ (deadCenter × SUB)²`. *Why:* lint allows only `abs/floor/imul/max/min`, and squared comparisons are exact. Largest value: `(10 × 4096)² ≈ 1.7e9`, far below 2^53. `≤` makes line-cutters score the higher ring and the outer edge count, as in archery. *Alternative:* `floor(sqrt(d²) × 10 / R)`. Rejected: needs `Math.sqrt` and rounds at the lines.
- **Which target:** search `nearby(objects, toY)` (the landing spot, not the rider; a gallop shot lands up to ~4 rows ahead) for `category === 'target'`, keep those within their radius, pick the smallest `d²`, ties to the first in course order. Adjacent targets can only touch at their edges, so ties are a corner case kept defined for SS-11.
- **Arrow remembers its pace.** `buildArrow` takes the rider's pace and stores `pace` (the pace name, like `rider.pace`) on the arrow; `arrowLanded` is unchanged. *Why:* the multiplier rewards the risk taken at release; scoring by pace at landing would let a player spur after firing for free. *Alternative:* look up the pace at landing. Rejected for that reason.
- **Points:** `base = ringPoints + (deadCenter ? bonus : 0)`; `points = floor(base × num / den)` with `RULES.scoring = {deadCenterBonus: 5, pace: {trot: {num: 1, den: 1}, canter: {num: 3, den: 2}, gallop: {num: 2, den: 1}}}`. The event carries both so SS-10 can apply the crowd multiplier to `points` and SS-14 can break them down.
- **Scoring point in the step:** right after `advanceArrows`, before the crash and over branches, each landed arrow is scored in landing order; its `targetHit` is pushed directly after its `arrowLanded`. So arrows land and score during crashes and after `over`.
- **Miss distance:** `RULES.targets.missRows = 6`. A target is missed on the first tick `world.distance > centerY + missRows × TILE`, if its key is in neither `targetsHit` nor `targetsMissed`. Checked after scroll (and mud), in the normal branch only. Candidates: targets whose miss line lies between the previous and new distance, found with a row search like `nearby`; a target is added to `targetsMissed` (sorted) and `targetMissed` emitted. Hits made before the line add the key to `targetsHit`, so it can never be missed.
  - *Why 6:* after a crash the rider can restart as little as `(missRows − respawnRows − 1)` rows past the target center (respawn floors to a row), and a shot can land at most `wobble.max` behind its launch point, so a shot after respawn reaches back at most `24 + 16 = 40` px past a center: needs `(6 − 3 − 1) × 32 = 64 > 40`. An arrow in flight that can still hit must have been fired at most 40 px past the center, and the rider travels at most `768 × 34 / 256 ≈ 102` px during its flight: `142 < 192`. A config test computes both bounds from `RULES` so a later tuning change can't break "missed is final" silently.
  - *Alternative:* keep a "missed" flag and refuse to score arrows on missed targets. Rejected: a visible hit that scores nothing reads as a bug.
- **Keys:** `pickupKey` is renamed `tileKey` (it's now used for pickups and targets); `picked`, `targetsHit` and `targetsMissed` are sorted arrays of tile keys. Each target appears in at most one of the two target lists.
- **New state fields:** `score` (0), `targetsHit` ([]), `targetsMissed` ([]). All integers, so the fingerprint covers them.
- **Events:** `targetHit {tick, kind, key, ring, deadCenter, base, points, x, y, dx, dy}` (`dx, dy` = landing − center, sub-px, for the hit mark) and `targetMissed {tick, kind, key}`.
- **Purity:** `targets.js` imports only rules, the legend and `obstacles.js` helpers. Integer math only.
- **Determinism script:** unchanged input, new `SCRIPT_FINGERPRINT` (state gains fields). Whether the script hits a target doesn't matter; targets get their own scripted test on a fixture course.
- **`rulesVersion` stays 1.** Scores exist for the first time, but nothing has recorded or compared one; SS-14 introduces run records and is the first point a version matters.
- **Scene hookup (temporary):** on `targetHit`, place a pooled `target_hitmark` sprite (max 64, oldest reused) at the target center plus `(dx, dy)`, scrolling with the world, in place of the `arrow_stuck` mark for that arrow; float a `+points` text (and `DEAD CENTER`) above the target for ~600 ms. On `targetMissed`, set the target's alpha to 0.5. `UIScene` reads `score` from the engine.

## Risks / Trade-offs

- [Rings 1.6 px wide on the large butt and 1.2 px on the small one are finer than a draw tick moves the landing (~4.7 px)] → Aim also comes from lane position and timing, so the full ring range is reachable; whether it feels fair is an SS-18 question, and radii and ring count are config.
- [A 1 px dead-center core is mostly luck] → That's the intent of a rare bonus; size and bonus are config.
- [Missed targets are reported 6 rows behind, after they've scrolled off screen] → Fine for scoring; SS-10's streak break comes a moment late, which nobody sees. SS-18 can lower it only if the config test still passes.
- [Several hits on one target let a player farm a target] → Targets pass in under a second at Trot and the reload is 18 ticks, so two or three arrows at most. Tuned in SS-18 if needed.
- [Renaming `pickupKey` touches tests and the scene] → Four call sites, all in this repo.

## Migration Plan

None. Nothing stores run states yet. Tests that build states by hand get the new fields from `createState`.
