# Proposal

## Why

Vikunja: **SS-4**. Target version: **0.0.4**. Obstacles (SS-5), the bow and targets (SS-6, SS-7) and the tournament (SS-12) all need a course to put things on, and right now the Course scene shows five hard-coded placeholders on a loop. The plan says each day's course is stitched from hand-made segments by a seeded RNG, so every run is different but the difficulty stays controlled. Courses decide where every scoring chance and hazard sits, so building them has to be pure and repeatable like the rest of the engine: the same day and seed must always give the same course, in browsers and in Node, or run records can't be replayed.

## What Changes

- **Segment format** in a new `src/courses/` folder (data only). Each segment is a short ASCII grid, 11 characters wide (one per tile column), written top to bottom the way it looks on screen. A legend maps each character to an object kind: obstacles (hay, fence, barrel, cart, mud), arrow bundles, target butts (large, small) and penalty objects (spectator, herald, banner). Each segment also has an id, a tier (0 = calm) and nothing else, so the ASCII is the fixture: tests and segment authors read the same thing.
- **Day table** (`src/courses/days.js`): for Day 1–7, the course length in rows, the weighted segment pool, how many busy segments may run before a calm breather (the density knob), and the object kinds allowed that day.
- **`buildCourse(day, seed)`** in `src/core/course.js`: stitches segments with its own seeded RNG (derived from the run seed and the day, so it doesn't use up the run's random numbers). Every course opens and closes with a calm segment and never repeats a segment back to back. It returns plain integer data: the segment ids in order, the length in rows, and a sorted list of placed objects (kind, category, column, row, size).
- **Validator** (`src/core/courseCheck.js`), one check for a single segment or a whole course, used by tests and `npm run course`: rows are 11 characters with known symbols, obstacles and pickups are on the trail, targets and penalty objects are on the verges, the rider always has a way through (an open lane or a jumpable obstacle, with lane changes and jumps spaced as the rider can actually manage), segment edges are clear so any two segments can be joined, and spacing minimums from `RULES.course` are respected.
- **`courseToAscii(course)`** draws a built course back as ASCII, for readable test failures and for a new `npm run course -- <day> <seed>` script that prints a course in the terminal.
- **Starter content:** at least 3 calm and 12 busy segments across tiers 1–4, enough for all 7 days' pools.
- New rules tunables in `src/config/rules.js` under `course`: rows per tile, seam rows, lane-change rows, minimum jump gap, minimum target gap per side.
- The purity lint covers `src/courses/` too, and engine files may import course data.
- **Temporary scene hookup** (SS-8 replaces it): the Course scene builds the course for its day and draws the placed objects as placeholders that scroll with the engine's distance, so a course can be checked in the browser. Nothing collides yet.
- Unit tests: format and legend errors, every segment valid, every day's course valid across many seeds, same input = same course, calm start and end, and a recorded course fingerprint per day so any edit to segments or the day table is a deliberate change.

## Non-goals

- No collisions, crashes, jumping over obstacles, mud slowdown or pickups taking effect (SS-5, SS-6). Objects are placed, not simulated.
- No moving objects (squires, chickens, pigs, rival riders, cart targets, swinging targets) or pennants (SS-5, SS-11). The legend is built so those tickets add symbols.
- No targets that score, no ring geometry (SS-7).
- The course isn't added to the engine state yet, and reaching the end of a course does nothing (SS-9 ends the course, SS-12 owns the run seed and days).
- No real rendering, ground themes (lists, village, castle) or camera (SS-8). The scene hookup is placeholders only.
- No balancing: lengths, weights and spacings are starting values, tuned in SS-18. `npm run sim` (SS-14) is the real "can a bot finish it" check.
- `rulesVersion` stays 1: nothing is scored or recorded yet. From here on, a change to segments or the day table counts as a rules change.

## Capabilities

### New Capabilities
- `course-builder`: the segment format and legend, the day table, seeded stitching into a course, the validity rules every segment and course must meet, and the ASCII view.

### Modified Capabilities
- `code-quality`: the engine purity lint also covers course data, and engine files may import it.

## Impact

- New: `src/courses/{legend,segments,days,index}.js`, `src/core/{course,courseCheck,hash}.js`, `scripts/course.js`, `tests/core/{course,courseCheck,segments}.test.js`, `e2e/course.spec.js`.
- Changed: `src/core/engine.js` (fingerprint uses the shared hash, same values), `src/config/rules.js` (`course` tunables), `eslint.config.js` (purity for `src/courses/`, core may import `../courses/*.js`), `src/scenes/CourseScene.js` (draws the built course), `package.json` (`course` script, 0.0.4), README (course section), CHANGELOG.
- No new dependencies. The engine state, its fingerprint and `rulesVersion` don't change.
