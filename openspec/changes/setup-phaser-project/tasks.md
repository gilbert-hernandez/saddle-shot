# Tasks

## 1. Scaffold

- [x] 1.1 Create `package.json` (0.0.1, exact pins matching `~/SplatAttack`, dev/build/preview/test), `.gitignore`, `.prettierrc.json`; verify `npm install` gives Phaser 4.2.1
- [x] 1.2 Add `index.html`, `vite.config.js` (relative base, version defines), `src/main.js`; verify the dev server shows the canvas with no errors
- [x] 1.3 Add `src/config/` (display, course playfield constants, flow, debug keys, layout with landscape and portrait screens) and `src/layout/layout.js`, with tests for the layout lookup and the portrait screen

## 2. Assets

- [x] 2.1 Add `src/assets/manifest.js` with `validate()` covering SS-22 to SS-28, and tests for valid and invalid entries
- [x] 2.2 Write `ASSETS.md` (conventions, originality rule, per-ticket tables, delivery steps) and the manifest sync test
- [x] 2.3 Add `src/assets/available.js` and placeholder generation with a distinct shape per category, and tests for its pure parts

## 3. Versioning

- [x] 3.1 Add `versionLabel()` with tests, and the version on Title
- [x] 3.2 Add `CHANGELOG.md` and the agreement test; verify it fails on a deliberate mismatch

## 4. Scenes

- [x] 4.1 Add Boot and Preload (progress bar, load what exists, placeholders, one dev warning)
- [x] 4.2 Add Title, CourseIntro, Course and UI; Course shows a placeholder trail scrolling inside the 352 px playfield, with the rider placeholder and an empty HUD frame
- [x] 4.3 Add Pause, BonusRange, Tally and GameOver stubs, the shared day counter, and the dev-only `T` (end course) and `G` (game over) keys

## 5. Docs and verification

- [x] 5.1 Add README, LICENSE (MIT) and ART-LICENSE.md; confirm `PLAN.md` is in the repo
- [x] 5.2 Run tests and `npm run build`; verify `npm run preview` behaves like dev without debug keys
- [x] 5.3 Manual check with `npm run dev`: loading → Title with version → Day 1 intro → Course with scrolling trail → Esc pause and resume → `T` through BonusRange and Tally to Day 2 → `G` game over → Title; resize stays centered and crisp; only the placeholder warning in the console
  - _Verified in browser by Gilbert 2026-11-27 (also covered by an automated Chromium run)._
- [x] 5.4 Confirm `package.json` is 0.0.1 and add its dated CHANGELOG.md section naming SS-1

## 6. Repository

- [x] 6.1 Commit in two steps, as in SA-1: plan and OpenSpec setup with this proposal, then the scaffold (v0.0.1)
- [ ] 6.2 Create the private GitHub repo `gilbert-hernandez/saddle-shot` (description, no generated README or license), add it as `origin`, and push `master`; verify the files and both licenses show on GitHub
