# Changelog

All notable changes to Saddle Shot. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

Versioning is [SemVer](https://semver.org/) 0.x. Each Dev ticket bumps the patch, and the last ticket of a milestone bumps the minor (M1 = 0.1.0, M2 = 0.2.0, M3 = 0.3.0). Ticket numbers (SS-n) refer to the Saddle Shot project in Vikunja.

## [0.0.6] - 2026-11-28

### Added

- **The bow** (SS-6): hold Draw Left or Draw Right to pull the bow and let go to fire toward that side. The longer the draw, the farther the arrow flies from the trail, up to full draw. Arrows keep the horse's forward speed, so you have to lead targets, more at a gallop. Holding past full draw makes the aim wobble, and the landing spot is shifted by the run's seeded random numbers, so replays match. A too-short draw cancels and keeps the arrow, both sides at once start nothing, and there's a short reload between shots. Arrows land where they stop (`arrowLanded`, with `offField`); what they hit comes in SS-7.
- **Quiver and arrow bundles:** a run starts with 12 arrows, at most 12. With none left a draw does nothing and reports `dryDraw`. Riding over an arrow bundle adds 6, capped at 12. Each bundle can be collected once per run, and one passed with a full quiver is left for later.
- New events: `drawStarted`, `fired`, `drawCancelled`, `dryDraw`, `arrowLanded`, `pickedUp`. A crash cancels a draw without losing the arrow, and arrows in flight still land during a crash and after the run is over. All the numbers are in `src/config/rules.js` under `bow`, `quiver` and `pickups`.

### Changed

- The draw bits in the input mask now act. The engine state gains `quiver`, `bow`, `arrows` and `picked`, and the run RNG has its first user, so the recorded engine fingerprint changed on purpose. `rulesVersion` stays 1 because nothing is scored yet. Target spacing stays at 3 rows after checking it against draw time.
- The stub course maps Q and E to Draw Left and Draw Right, shows a draw meter above the rider that shakes while wobbling, draws arrows in flight with a small arc, leaves marks where they land and hides collected bundles. The HUD shows the engine's quiver and flashes `EMPTY` on a dry draw.

## [0.0.5] - 2026-11-28

### Added

- **Obstacles and crashes** (SS-5): the engine now rides the course for its day and seed and checks the rider's hitbox against nearby obstacles every tick. Hay, fences and loose chickens must be jumped. Barrels, carts, squires, loose pigs and rival riders must be steered around, even in the air. Mud caps the speed while you ride through it. A crash costs a horseshoe and freezes the rider briefly. Then it restarts 3 rows back at Trot, invulnerable until clear. A run starts with 3 horseshoes, and losing the last ends it (`outOfHorseshoes`). New events: `crashed`, `respawned`, `enteredMud`, `outOfHorseshoes`. All the numbers are in `src/config/rules.js`.
- Moving obstacles: chickens and pigs run across the trail, and rival riders ride up it and cut one lane across. Each is written at the tile where the rider meets it and gets a seeded direction when the course is built. Their positions depend only on the rider's distance, so they replay exactly. The course checker blocks each one's footprint, and a test rides the real engine past them in every lane to make sure the footprints are right.
- New symbols `q` (squire), `k` (chicken), `p` (pig) and `r` (rival), and 5 new segments: chicken run, squire post, pig crossing, rival cut and rival gauntlet. Chickens appear from Day 1, squires and pigs from Day 2, rivals from Day 4.

### Changed

- `createState(seed, day)` records the day, seed, horseshoes and whether the run is over. `step` takes an optional course for tests. The recorded engine and course fingerprints changed on purpose. `rulesVersion` stays 1 because nothing is scored yet.
- The stub course draws moving obstacles where the engine puts them, plays the crash placeholder, blinks the rider while it's invulnerable, shows `MUD` in the dev label, and goes to Game Over after the last crash. The HUD hides lost horseshoes.

## [0.0.4] - 2026-11-28

### Added

- **Course builder** (SS-4): courses are stitched from hand-made segments. A segment is written as ASCII (11 characters per 32 px row, top line first, as on screen) using a legend of hay, fences, barrels, carts, mud, arrow bundles, target butts, spectators, heralds and banners. A day table sets each of the 7 days' length, weighted segment pool, busy-run limit and allowed objects. `buildCourse(day, seed)` gives the same course for the same day and seed, opens and closes with a calm segment, and never uses the run's own random numbers. A validator checks every segment and built course: objects in the right place, clear segment edges, target spacing, and always a way through for the rider (spacing rules in `RULES.course`). There are 3 calm and 12 busy segments to start.
- `npm run course -- <day> <seed>` prints a course as ASCII and checks it.

### Changed

- The stub course draws the day's built course as placeholders that scroll with the ground, in place of the five looping placeholders. Nothing collides yet.
- The engine purity lint also covers `src/courses/`, and the engine may import course data.

## [0.0.3] - 2026-11-28

### Added

- **Core engine** (SS-3): a pure, deterministic engine in `src/core/`. It runs fixed 60 Hz ticks with a seeded RNG and integer math only, so the same seed and inputs give the same run in browsers and Node. It covers the per-tick input mask, forward scrolling that never stops, steering with acceleration clamped to the 3-tile trail, Trot/Canter/Gallop with speed easing, jumping with a cooldown, and `paceChanged`/`jumped`/`landed` events. Rules tunables and `rulesVersion` 1 live in `src/config/rules.js`. A lint rule keeps the engine pure, and a fingerprint test checks that Node and the browser agree.

### Changed

- The stub course runs on the engine: the ground scrolls by engine distance, and the placeholder rider steers (A/D, ←/→), changes pace (W/S, ↑/↓) and jumps (Space). The mapping is temporary until SS-8. Dev builds show the pace at the top of the playfield.

## [0.0.2] - 2026-11-28

### Added

- **Dev tooling** (SS-2): `npm run check` (Prettier, ESLint, JSDoc type-check, unit tests), `npm run coverage`, Playwright browser tests with a video per test (`npm run e2e`, scene flow, scaling, version label, placeholders, focus, and a production-build test), `npm run record` for a gameplay video, `npm run release:check` and `npm run release:archive`, and GitHub Actions running check, build and e2e on every push and pull request.

### Changed

- The dev server has its own strict port, 5177 (it took Vite's 5173, the same as Gun Hands). Browser tests use 5178 and 5179.

## [0.0.1] - 2026-11-27

### Added

- **Project setup** (SS-1): Vite + Phaser 4.2.1 scaffold, the scene flow (Boot, Preload, Title, CourseIntro, Course, UI, BonusRange, Tally, Pause, GameOver), a layout config with landscape and portrait screens, an asset manifest with generated placeholders, the `ASSETS.md` art spec, the version on the title screen, and a test that keeps this file in step with `package.json`.
