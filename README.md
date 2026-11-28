# Saddle Shot

A single-player, score-chasing mounted-archery game. Ride a medieval tournament course top-down, dodge obstacles, and draw and release arrows at passing targets, scoring by how close each one lands to the bullseye. Built with **Phaser 4** and **Vite**, in plain JavaScript (ES modules). Code by Gilbert; art by david.

## Scripts

Needs Node.js 20+ (developed on 24) and a browser with WebGL.

```bash
npm install        # once
npm run dev        # dev server with hot reload
npm test           # unit tests (Vitest)
npm run build      # static production build into dist/
npm run preview    # serve dist/ locally
```

`dist/` runs from any static web server and any path. The dev server is at http://localhost:5177. In `npm run dev`, each scene shows its name, and in a course `T` ends the course (Bonus Range → Tally → next day) and `G` ends the run.

### Ports

Each game has its own ports, all strict: a taken port is an error, never a move to the next one.

| Port | Used by                                             |
| ---- | --------------------------------------------------- |
| 5177 | `npm run dev` (and `npm run record`)                |
| 5178 | `npm run e2e`: its own dev server                   |
| 5179 | `npm run e2e`: its own production build (`preview`) |

Gun Hands uses 5173 and Splat Attack 5174–5176.

### Code checks

```bash
npm run check          # format check, lint, type-check, unit tests; run before committing
npm run format         # rewrite files in the project style (Prettier)
npm run lint           # ESLint
npm run typecheck      # type-check the JSDoc (tsc)
npm run coverage       # unit-test coverage; HTML report in coverage/index.html
```

### Browser tests and videos

```bash
npx playwright install chromium   # once
npm run e2e                       # browser tests against dev and production builds
npm run record -- [out.webm]      # video of the scene flow; needs `npm run dev` running
```

`npm run e2e` starts its own servers on 5178 and 5179 and never reuses a running one, so it always tests Saddle Shot. Each test leaves `test-results/<test>/video.webm`, and `npx playwright show-report` opens the report. Tests read game state through `window.__GAME__` (dev builds only) and fail on any page or console error. Wait on state or frames with the helpers in `e2e/support.js` (`waitForScene`, `waitFrames`), never on the clock; `openGame` opens the game and collects errors, `startCourse` goes from Title into the Day 1 course, `clickButton` clicks a scene's button with the mouse and `openPause` opens Pause. Tests block the browser's own focus changes (`ignoreWindowBlur`); `blurWindow` sends one on purpose (`e2e/focus.spec.js`). `e2e/production.spec.js` checks the production build: no `window.__GAME__`, `T` and `G` do nothing, and the plain version label.

`npm run record` plays Title → Day 1 → Pause → `T` → Bonus Range → Tally and writes `videos/<timestamp>.webm`, plus an `.mp4` when ffmpeg is installed. Set `URL` to record another server.

GitHub Actions runs check, build and e2e on every push and pull request; a failed run keeps its report and videos for 14 days.

## Layout

```
src/main.js                Phaser.Game config (960×540, FIT, pixelArt, no physics)
src/config/                tunables: rules (engine), display, course playfield, flow, layout (landscape + portrait)
src/core/                  the pure engine: rng, input, rider, world, engine (no Phaser)
src/util/fixedStep.js      frame time → whole 60 Hz engine ticks
src/layout/layout.js       the active layout (landscape until SS-16)
src/assets/manifest.js     every graphic, plus validate()
src/assets/placeholders.js generated stand-ins for missing art
src/assets/img/            david's PNGs go here
src/scenes/                Boot → Preload → Title → CourseIntro → Course (+ UI) → BonusRange → Tally → GameOver, Pause
tests/                     unit tests
e2e/                       browser tests (Playwright) and their helpers
scripts/                   record and release scripts
ASSETS.md                  the art spec
PLAN.md                    the overall plan
openspec/                  specs and changes
```

## Engine

`src/core/` is the game's rules, kept pure so the same seed and inputs give the same run in every browser and in Node (the base for run records and replays):

```js
import { INPUT, createState, step } from './src/core/engine.js';

let state = createState(12345); // unsigned 32-bit seed
const out = step(state, INPUT.STEER_RIGHT | INPUT.SPUR); // one 60 Hz tick
state = out.state; // a new object; the old state is never changed
out.events; // [{ type: 'paceChanged', tick: 0, from: 'trot', to: 'canter' }]
```

- **Units:** positions are sub-pixels (1/256 px), speeds are sub-pixels per tick, times are ticks. The state holds integers only; scenes divide by `SUB` (256) to draw.
- **Input bits:** `STEER_LEFT 1`, `STEER_RIGHT 2`, `SPUR 4`, `REIN 8`, `DRAW_LEFT 16`, `DRAW_RIGHT 32` (reserved until SS-6), `JUMP 64`. Steering acts while held; spur, rein and jump act on the press. Keyboard, touch and replays all produce these masks.
- **Events:** `paceChanged`, `jumped`, `landed`, each with the tick it happened on.
- **Purity:** `npm run lint` fails if `src/core/` or `src/config/rules.js` imports anything else, uses a browser or Node global (clock included), uses `Math` beyond `abs`/`floor`/`imul`/`max`/`min`, or writes a non-integer number. All rule values live in `src/config/rules.js`.
- **Rules version:** raise `RULES_VERSION` in `src/config/rules.js` with any change that affects scores or bot behavior. A rules change usually moves the fingerprint of the shared test script; update `SCRIPT_FINGERPRINT` in `tests/core/script.js` on purpose (`tests/core/determinism.test.js` and `e2e/engine.spec.js` both check it).

## Adding art

Name and size the PNG as listed in [ASSETS.md](ASSETS.md), copy it into `src/assets/img/`, and reload (restart `npm run dev` if it isn't picked up). New assets go in both `manifest.js` and `ASSETS.md`; `npm test` fails if they disagree.

## Version

`package.json` is the only source; the title screen shows it. Each Dev ticket bumps it and adds a dated `CHANGELOG.md` section (`npm test` fails if they differ). After merging to `master`, `npm run release:check` lists anything wrong; when it says ready, push the annotated tag `v<version>`. For a milestone, `npm run release:archive` then writes `release/saddle-shot-<version>.tar.gz` and its `.sha256` for the GitHub pre-release.

## Workflow

Tracked in the Vikunja project **Saddle Shot** (`SS`). One Dev ticket = one OpenSpec change = one branch: propose → review → apply → archive → tag. Art tickets (SS-21 to SS-28) don't use OpenSpec.

## License

Code is under the [MIT License](LICENSE). Artwork is copyright its artist, david, all rights reserved: see [ART-LICENSE.md](ART-LICENSE.md).
