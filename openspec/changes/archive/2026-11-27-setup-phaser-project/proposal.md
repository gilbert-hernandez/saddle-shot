# Proposal

## Why

Vikunja: **SS-1**. Target version: **0.0.1**. `~/MyGames/SaddleShot` only has `PLAN.md`, git and OpenSpec so far. Every later ticket needs a dev server, the scene structure, a config home, an asset pipeline that doesn't wait on david's art, and versioning that works from the first change.

## What Changes

- Add a Vite + Phaser 4 project (exact pins, same versions as `~/SplatAttack`) with `npm run dev`, `build`, `preview` and `test` (Vitest).
- Game config: 960×540, FIT scaling centered, `pixelArt: true`, no physics engine.
- A layout config with landscape (960×540) and portrait (360 wide, 640–780 tall) screens. Only landscape is used until SS-16.
- Scene skeleton: Boot → Preload → Title → CourseIntro → Course (with UI on top) → BonusRange → Tally → GameOver, plus Pause.
- One asset manifest covering Art tickets SS-22 to SS-28, with generated placeholders for missing files.
- `ASSETS.md` art spec, kept in sync with the manifest by a test.
- `src/config/` for tunables.
- Version from `package.json` on the title screen (`-dev (<commit>)` in dev), `CHANGELOG.md`, and a test that they agree.
- README, MIT license for code, `ART-LICENSE.md` for david's art. `PLAN.md` stays in the repo.
- A private GitHub repo, `gilbert-hernandez/saddle-shot`, with `master` pushed for the first time, so SS-2's CI has somewhere to run.

## Non-goals

- No gameplay: the engine starts in SS-3, rendering and keyboard input for riding in SS-8.
- No lint, type-checking, coverage, Playwright or CI (SS-2).
- No portrait switching or touch input (SS-16); the portrait layout only exists as config.
- No real art, no sound, no deployment.

## Capabilities

### New Capabilities
- `project-setup`: running and building the game, display scaling, layout config, scene flow skeleton, config home.
- `assets`: the manifest, loading by key, and placeholders.
- `versioning`: the single version source, title label, and changelog agreement.

### Modified Capabilities
_None (first change)._

## Impact

- New: `package.json`, `vite.config.js`, `index.html`, `.gitignore`, `.prettierrc.json`, `src/**`, `tests/**`, `ASSETS.md`, `CHANGELOG.md`, `README.md`, `LICENSE`, `ART-LICENSE.md`.
- New GitHub repo `gilbert-hernandez/saddle-shot` (private) as `origin`.
- Dependencies: `phaser` 4.2.1 (runtime), `vite` 8.3.8 and `vitest` 5.1.0 (dev), all exact pins.
