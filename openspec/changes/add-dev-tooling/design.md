# Design

## Context

Splat Attack (`~/SplatAttack`) has this tooling working locally and on GitHub Actions, including the release archive it added after SA-2. SS-1 already formats with the same Prettier settings, injects the version, sets `window.__GAME__` only in dev, and turns the `T`/`G` keys on only when `DEBUG.enabled` (dev). It sets no server port, so `npm run dev` takes 5173, which Gun Hands also uses.

## Goals / Non-Goals

**Goals:** one command before every commit; the same commands in CI; browser tests that don't flake; ports that never collide with the other games.

**Non-Goals:** raising coverage numbers; testing on browsers other than Chromium; Splat Attack's game-specific helpers (match runner, touch fingers, board reads).

## Decisions

- **Same tool versions as Splat Attack, exact pins:** `@eslint/js` 10.0.1, ESLint 10.15.0, `eslint-config-prettier` 10.1.8, `globals` 17.14.0, Prettier 3.10.1, TypeScript 7.0.2, `@types/node` 24.19.2, `@vitest/coverage-v8` 5.1.0, `@playwright/test` 1.65.1.
- **Ports 5177 / 5178 / 5179, all strict, never reused.** Gun Hands uses 5173 and Splat Attack 5174–5176. `vite.config.js` sets `server: { port: 5177, strictPort: true }`; Playwright starts its own dev server on 5178 and `vite preview` on 5179 with `reuseExistingServer: false`, so it can never test another game. `npm run record` defaults to 5177.
- **Copy and trim, don't reinvent.** `eslint.config.js`, `jsconfig.json`, `.prettierignore`, `playwright.config.js`, the CI workflow and the release scripts come from Splat Attack, with names, ports and paths changed. The core purity and view rules in Splat Attack's ESLint config stay out until SS-3 creates `src/core/`. CI drops Splat Attack's `sim` steps.
- **Test state, not time.** Specs wait on scene state through `window.__GAME__` (`waitForScene`, `waitFrames`) and never assert elapsed wall-clock time.
- **`ignoreWindowBlur` in every spec, through `openGame`.** SS-1 doesn't pause on blur yet, but Phaser reacts to focus changes and a later ticket will add pause-on-blur; starting with the helper means no spec has to change then. Blurs a test sends itself still get through.
- **Console errors fail flow tests.** `openGame` collects page and console errors; specs assert the list is empty, apart from the one dev placeholder warning (a warning, not an error, so it isn't collected).
- **Production build test** runs in its own Playwright project against `vite preview` after a build: no hook, `T`/`G` do nothing in a course (Course stays active), and the label is the plain `v<version>`. *Alternative:* grep `dist/` for strings; rejected because it doesn't prove behavior.
- **Release scripts split as in Splat Attack:** `scripts/release.js` holds the pure `releaseProblems(state)` and `newestChangelogVersion(text)`, unit-tested; `scripts/releaseState.js` reads git and files; `release-check.js` and `release-archive.js` are thin. Problems: dirty tree, not on `master`, version already tagged locally or on origin, version not above the newest tag, changelog mismatch; origin unreachable is itself a problem. The archive also accepts a commit already tagged with its version, and is named `saddle-shot-<version>.tar.gz`.
- **`tests/changelog.test.js` uses `newestChangelogVersion`,** so the test and the release check parse the changelog the same way.
- **`PLAN.md` and `openspec/` stay out of Prettier and ESLint;** they're written by hand. Generated folders (`coverage/`, `test-results/`, `playwright-report/`, `videos/`, `release/`) are git-ignored and skipped by both.

## Risks / Trade-offs

- [Software WebGL on CI is slow] → one retry on CI, 15-minute job limit, as in Splat Attack.
- [Videos use disk] → git-ignored; CI uploads report and videos only on failure, kept 14 days.
- [First lint/type-check run finds problems in SS-1 code] → fix them in this change; behavior must not change, and the SS-1 unit tests and new e2e specs confirm it.
- [CI needs the GitHub repo] → it exists since SS-1; the branch is pushed only with Gilbert's OK.
