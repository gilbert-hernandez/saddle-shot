# Proposal

## Why

Vikunja: **SS-2**. Target version: **0.0.2**. The core engine starts in SS-3, and its mistakes are cheapest to catch with checks already running. Splat Attack's tooling works well locally and on GitHub Actions, so this brings it over as it stands now, release archive included. It also gives Saddle Shot its own ports: right now `npm run dev` uses Vite's default 5173, the same port as Gun Hands.

## What Changes

- Prettier (settings already in place), ESLint, JSDoc type-checking (`tsc -p jsconfig.json`) and Vitest coverage, with one `npm run check`.
- Own strict ports: dev 5177, e2e 5178, production-build tests 5179.
- Playwright `npm run e2e`: a video per test, and a shared `e2e/support.js` with `ignoreWindowBlur`, `openGame`, `waitForScene` and `waitFrames`. Specs cover the SS-1 scene flow (Title → CourseIntro → Course → Pause → BonusRange → Tally → next day, and GameOver → Title), scaling, the version label and the placeholder fallback.
- A production-build test: `window.__GAME__` is missing, the `T` and `G` keys do nothing, and the label is the plain version.
- `npm run record`: a scripted video of the SS-1 flow (.webm, plus .mp4 when ffmpeg is installed).
- `npm run release:check` (is this commit ready to tag?) and `npm run release:archive` (writes `release/saddle-shot-<version>.tar.gz` and its `.sha256`).
- GitHub Actions runs check, build and e2e on every push and pull request.

## Non-goals

- No gameplay, and no engine tooling: the `src/core/` purity lint (SS-3), replays and `npm run sim` (SS-14) come with the code they test.
- No automatic tagging, releasing or deploying, and no coverage threshold.
- No TypeScript conversion.
- No touch tooling (finger helpers, portrait specs); those come with SS-16.

## Capabilities

### New Capabilities
- `code-quality`: formatting, linting, type-checking, coverage, the combined check and CI.
- `browser-testing`: browser tests with videos, gameplay recording, and dev-only test hooks.

### Modified Capabilities
- `versioning`: adds the release check and the release archive.

## Impact

- New: `eslint.config.js`, `jsconfig.json`, `.prettierignore`, `playwright.config.js`, `e2e/**`, `scripts/{record,release,releaseState,release-check,release-archive}.js`, `.github/workflows/ci.yml`, `tests/release.test.js`.
- Changed: `package.json` (scripts, dev dependencies), `vite.config.js` (port, coverage), `.gitignore`, `tests/changelog.test.js` (shares the release parser), README, CHANGELOG; small fixes to existing code wherever lint or the type-check finds a problem.
- New dev dependencies, all exact pins matching Splat Attack. Nothing new ships in the game.
