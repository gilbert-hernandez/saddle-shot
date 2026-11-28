# Design

## Context

See proposal.md for why. The SS-3 engine (`src/core/`) is pure: plain-JSON integer state, `createState(seed)` / `step(state, input)`, a mulberry32 RNG (`seedRng`, `nextUint32`, `nextInt`) and positions in sub-pixels (1/256 px). The playfield is 11 columns of 32 px. The trail is columns 4–6; columns 0–3 and 7–10 are verges. The ESLint purity block lets core files import only `./*.js` and `../config/rules.js`. `src/courses/` doesn't exist yet. `CourseScene` draws five hard-coded placeholders that wrap around the screen. The manifest already has placeholder art for every kind in the legend (`obstacle_hay`, `obstacle_fence`, `obstacle_barrel`, `obstacle_cart` 32×64, `obstacle_mud`, `arrow_bundle`, `target_butt_large`, `target_butt_small`, `char_spectator_cheer`, `char_herald_idle`, `obstacle_banner`).

## Goals / Non-Goals

**Goals:** a segment format that a person can read and write by hand; course output that SS-5, SS-7 and SS-8 can use without reshaping; validity checks strong enough that a broken segment never reaches a player.

**Non-Goals:** simulating the rider through the course (that is `npm run sim`, SS-14); final segment content and balance (SS-18).

## Decisions

- **Rows are tiles.** A course is a column of 32 px rows. Row 0 is the first row the rider meets, and row `r` begins `r × 32 px` past the course start. The scene (and later the engine) converts with `row × RULES.tile × SUB`. *Alternative:* free sub-pixel positions per object; rejected because hand-written ASCII can't express them, and 32 px steps are plenty for placing objects. Later tickets can add a per-kind offset if art needs it.
- **Segments are written as ASCII, top row first.** `rows: ['....s.T....', ...]` reads like the screen. The parser reverses the list so row 0 is the bottom line. The segment file is the fixture, so there's no second test format to keep in sync. Strict 11 characters, no separators. An error names the segment id, the row (as written, counting from the top, 1-based, so it matches what the author sees) and the column.
- **Legend** (`src/courses/legend.js`), one place for symbol → `{kind, category, rows, blocks, jump}`:

  | Symbol | Kind | Category | Rows | Rider |
  | --- | --- | --- | --- | --- |
  | `h` | hay | obstacle | 1 | jump |
  | `f` | fence | obstacle | 1 | jump |
  | `b` | barrel | obstacle | 1 | blocks |
  | `c` | cart | obstacle | 2 | blocks |
  | `~` | mud | obstacle | 1 | passes (slows in SS-5) |
  | `a` | arrowBundle | pickup | 1 | passes |
  | `T` | targetLarge | target | 1 | n/a (verge) |
  | `t` | targetSmall | target | 1 | n/a (verge) |
  | `s` | spectator | penalty | 1 | n/a (verge) |
  | `e` | herald | penalty | 1 | n/a (verge) |
  | `n` | banner | penalty | 1 | n/a (verge) |

  A multi-row object is written once, at its bottom row (the end the rider reaches first), and the rows above it must be `.`. The validator checks that. SS-5 and SS-11 add moving kinds and pennants as new symbols.
- **Day table** (`src/courses/days.js`): `{ length, pool: [[id, weight], ...], maxBusyRun, kinds: [...] }` per day, index 0 = Day 1. Calm segments come from the same pool (the tier-0 entries), so each day can pick its own calm style. Starting values: lengths of 200, 230, 260, 300, 340, 380 and 420 rows (Day 1 at Trot ≈ 70 s, Day 7 at Canter ≈ 100 s); `maxBusyRun` 2 on Day 1 rising to 5 on Day 7; carts and barrels from Day 2; heralds and banners from Day 3. Exact pools are chosen when the segments are written (task 2.2).
- **Tiers** are a hand-set difficulty label (1 = one obstacle and easy targets … 4 = dense, lane changes and jumps). They only shape the pools; the builder doesn't read them except to tell calm (0) from busy.
- **Course seed:** `nextUint32(seedRng((seed ^ Math.imul(day, 0x9e3779b1)) >>> 0)).value`. Each day gets its own stream and the run's `state.rng` is never touched, so later tickets that draw from the run RNG don't reshuffle courses, and a course can be built before or outside a run. *Alternative:* draw from `state.rng`; rejected because then adding a single random draw anywhere in the engine would change every course.
- **Stitching (`buildCourse`):**
  1. Pick an opening calm segment by weight from the day's calm entries.
  2. Loop while the total length is below the day's length: if the busy run has reached `maxBusyRun`, pick a calm segment, else pick a busy one; either way, leave out the segment just placed (re-weight the rest). Weighted picks use `nextInt(rng, totalWeight)`.
  3. If the last segment isn't calm, add a closing calm segment (again not equal to the previous one; a pool with a single calm entry is fine because a busy one is always in between).
  4. Place each segment's objects at `row + segmentStart`; sort by row, then column.
  
  Output: `{ day, seed, length, segments: [{id, start}], objects: [{kind, category, col, row, rows}] }`, plain integers and strings.
- **Validator (`src/core/courseCheck.js`)** works on a parsed grid, so one function checks a single segment and a whole course. It returns a list of problems (empty = valid) and tests assert on that list; `parseSegment` throws for format errors (width, unknown symbol) because nothing else can run on a broken grid. Checks:
  - placement: obstacle/pickup on trail columns only, target/penalty on verges only, no overlaps, multi-row objects fully inside the segment;
  - seams: no obstacles on the trail in the first and last `seamRows` rows (segments only; a course's seams are covered by its segments);
  - target gap: targets on the same side at least `targetGapRows` apart;
  - passability: a breadth-first search over `(row, column, rows since last jump, rows clear in this lane)`. Moving up one row in the same column is allowed unless the cell blocks; a jumpable cell is allowed only if `rowsSinceJump ≥ jumpGapRows`, and resets it. A sideways step to the next column happens between two rows and is allowed only when both columns have had no obstacle for the last `laneChangeRows` rows and the next. The search succeeds if any trail cell in the top row is reached. On failure it reports the furthest row reached, which points the author at the problem.
- **Spacing tunables** in `RULES.course` (rules, because they decide what a valid course is): `seamRows: 2`, `laneChangeRows: 2`, `jumpGapRows: 5`, `targetGapRows: 3`. These come from the SS-3 numbers at Gallop, the worst case: 3 px a tick forward and 2 px a tick sideways at most means a 32 px lane change takes about 1.5 rows, so 2; a jump plus cooldown is 48 ticks ≈ 144 px ≈ 4.5 rows, so 5. Target gap is a first guess for draw time, revisited in SS-6.
- **Purity lint:** add `src/courses/**` to the pure files, widen the core allow-list regex to also accept `../courses/[\w-]+\.js`, and give `src/courses/**` its own allow-list (`./*.js`, `../config/rules.js`). Course data never imports core.
- **`courseToAscii(course)`** rebuilds the grid from objects (writing each multi-row object's symbol at its bottom row) and prints top row first. `scripts/course.js` (Node) prints it with each segment's id at the row where it starts, and checks the course with the validator, so authoring a segment is: edit, `npm run course -- <day> <seed>`, `npm test`.
- **Course fingerprints:** reuse the FNV-1a idea from `engine.js`. Move the hash into `src/core/hash.js` (`hashJson`), used by both `fingerprint(state)` and the course test. The test records one value per day for seed 12345. The engine fingerprint value doesn't change because the hash is identical.
- **Scene hookup (temporary):** `CourseScene.init` builds `buildCourse(this.day, seed)` with the seed it already makes. `create` adds one placeholder image per object (key from a small kind → asset key map in the scene). `draw` places each at `riderY − (row × 32 − scrolled)` and hides it when off screen. The five hard-coded placeholders and the wrap-around code go. In dev builds `window.__GAME__` gets the current course, so an e2e test can check that objects come from the builder. The course is drawn once and simply ends; the ground keeps scrolling.

## Risks / Trade-offs

- [The search's rider model is simpler than the real rider (no pace or speed changes)] → it uses Gallop numbers, the hardest case. `npm run sim` in SS-14 rides the real engine and will catch anything the search misses.
- [Whole-tile placement looks gridded] → fine for placeholders; a per-kind pixel offset can be added in SS-17/SS-18 without changing the format.
- [Carts are static here, but in the game they cross the trail] → SS-5 decides cart motion. If carts move, the cart symbol becomes a spawn marker and the passability check treats its crossing rows as blocked. The format doesn't change.
- [Course fingerprints fail on every content edit] → expected, like the engine fingerprint: the failure is the reminder that course content is now rules content.
- [Hand-written content takes time] → 15 segments is enough for variety in the demo; more can be added later in data-only changes.

## Migration Plan

None. Nothing stores courses yet, and the engine state is unchanged.
