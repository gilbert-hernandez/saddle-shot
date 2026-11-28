# Tasks

## 1. Code checks

- [x] 1.1 Add Prettier, ESLint, TypeScript and coverage (exact pins), `eslint.config.js`, `jsconfig.json`, `.prettierignore`, the scripts and the coverage config; fix what they find in SS-1 code without changing behavior; verify each command passes
- [x] 1.2 Add `npm run check`; verify it fails on a deliberate format, lint, type and test error, one at a time
- [x] 1.3 Set the dev server to port 5177 (strict); verify `npm run dev` starts there and fails when 5177 is taken

## 2. Browser tests

- [x] 2.1 Add `playwright.config.js` (ports 5178/5179, strict, no server reuse, video per test, SwiftShader) and `e2e/support.js` (`ignoreWindowBlur`, `blurWindow`, `openGame`, `waitForScene`, `waitFrames`, `clickButton`, `openPause`); git-ignore the outputs
- [x] 2.2 Add e2e specs for boot → Title, Title → CourseIntro → Course, pause and resume, `T` through BonusRange and Tally to Day 2, `G` → GameOver → Title, scaling at a few window sizes, the version label and the placeholder fallback; each fails on unexpected console errors
- [x] 2.3 Add the production project and spec (no `window.__GAME__`, `T`/`G` do nothing, plain version label)
- [x] 2.4 Run the full suite three times in a row, once with Splat Attack's dev server up; verify no flakes and that it tests Saddle Shot

## 3. Recording

- [x] 3.1 Add `npm run record` (Title → course → pause → end course → Tally); verify it writes .webm and .mp4, and gives a clear message without the dev server

## 4. Release scripts

- [x] 4.1 Add `scripts/release.js` with unit tests for every problem, and switch `tests/changelog.test.js` to its changelog parser
- [x] 4.2 Add `scripts/releaseState.js`, `npm run release:check` and `npm run release:archive`; verify both list problems on this branch and write nothing

## 5. CI and docs

- [x] 5.1 Add `.github/workflows/ci.yml` (npm ci, check, Playwright Chromium, build, e2e, report and videos on failure)
- [x] 5.2 Update the README: commands, ports, browser tests, recording and the release steps
- [x] 5.3 Manual check: run `npm run check`, `npm run e2e` and `npm run record`; watch one e2e video and the recording; run `npm run dev`, open http://localhost:5177 and confirm Title shows `v0.0.1-dev (<commit>)`, the flow still works (Enter → intro → course, Esc pause/resume, `T`, `G`) and the console shows only the placeholder warning
- [x] 5.4 Push the branch (with Gilbert's OK); verify CI passes on GitHub
- [x] 5.5 Bump `package.json` to 0.0.2 and add the dated CHANGELOG.md section naming SS-2
