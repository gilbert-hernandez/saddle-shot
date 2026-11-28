# Design

## Context

Splat Attack (`~/SplatAttack`) runs the same stack and went through this exact ticket as SA-1. We reuse its patterns and generic code (manifest validation, placeholder generation, `available.js` file detection, version label, changelog test, layout lookup) and leave its gameplay code behind.

## Goals / Non-Goals

**Goals:** later tickets add modules without restructuring; missing art never breaks the game; the version is right from the first commit; the portrait screen in SS-16 is a layout addition, not a rewrite.

**Non-Goals:** no TypeScript, ECS or state library.

## Decisions

- **Phaser 4.2.1, Vite 8.3.8, Vitest 5.1.0, pinned.** The versions Splat Attack runs today. `base: './'` lets the build run from any path, including Arcade.
- **No physics engine.** Movement, collisions and arrow flight belong to the pure engine (SS-3 to SS-7). Arcade Physics would be a second source of truth and break replays.
- **Folders for later:** `src/core/` and `src/courses/` are created by SS-3 and SS-4, not here.
- **Layout config from day one.** `src/config/layout.js` holds `SCREENS` (landscape 960×540; portrait 360 wide, 640–780 tall) and per-scene positions for landscape. A small `src/layout/layout.js` returns the active layout; it always picks landscape until SS-16 adds orientation switching. Scenes read positions from it, never hard-coded numbers.
- **Playfield constants in config.** `src/config/course.js` defines the 32 px tile and the 11-tile (352 px) playfield with a 3-tile trail, so the Course stub and later tickets agree on sizes.
- **Art in `src/assets/img/`**, detected with `import.meta.glob`, so missing files cause no 404s.
- **Manifest keys drop the `ss_` prefix.** Categories: `rider`, `target`, `obstacle`, `char`, `tile`, `arrow`, `fx`, `ui`. Repeated entries (the three paces, the left/right draw, target sizes) are generated from lists in the manifest, so a rename after SS-21 is one edit plus `ASSETS.md`.
- **First-pass sizes:** rider 32×48 frames; targets and most obstacles 32×32; carts and rival riders 32×64; tiles 32×32; arrows 8×16; UI icons 16×16; title background 960×540. Frame counts are first guesses that SS-21 may change; the sync test keeps code and spec together.
- **SS-21 has no manifest entries:** its concept files and mock-ups aren't loaded by the game.
- **Placeholders show what they stand for:** a category color plus a simple shape (rings for targets, a horse-and-rider block for the rider, a crate for obstacles), so the scaffold reads at a glance before art lands.
- **Version:** Vite `define` injects the `package.json` version and the short commit; a pure `versionLabel()` formats it. With no commits yet, the label falls back to `v0.0.1-dev`.
- **Changelog test:** the newest `## [x.y.z] - YYYY-MM-DD` heading must equal the `package.json` version. An `[Unreleased]` heading is ignored.
- **Scene flow (stubs):** Title → CourseIntro ("Day 1") → Course + UI (a placeholder trail scrolling by and the HUD frame). Esc opens Pause. In dev only, `T` in Course ends the course and goes to BonusRange → Tally → CourseIntro for the next day, and `G` goes to GameOver, which returns to Title. The day travels in each scene's start data, and a pure `afterTally()` in `src/util/runFlow.js` picks the next scene, so the stubs walk Day 1–7 (after Day 7, a won GameOver). SS-12 replaces this with the real tournament state.

## Risks / Trade-offs

- [SS-21 may change sizes or frame counts] → placeholders and manifest change together; the sync test catches drift.
- [Copied setup drifts from Splat Attack] → accepted; separate repos are simpler than a shared package.
- [Scrolling stub in Course looks like gameplay] → it is visual only, driven by Phaser's update; SS-3 replaces it with the fixed-tick engine.
