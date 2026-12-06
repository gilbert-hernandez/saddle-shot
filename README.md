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
npm run course -- 3 12345  # print and check Day 3's course for seed 12345 (add --range for its Bonus Range)
npm run sim                # the balancing bot rides every day and whole tournaments for 100 seeds (--check: balance targets)
npm run replays            # check the stored run records (add a file to verify one record)
npm run art                # which art files are delivered or missing, and anything wrong with them
```

`dist/` runs from any static web server and any path. The dev server is at http://localhost:5177. In `npm run dev`, each scene shows its name, and in a course `T` ends the course (Bonus Range → Tally → next day) and `G` ends the run (both make the run not recordable), and on the end screen `R` saves the last run record as a JSON file.

### Ports

Each game has its own ports, all strict: a taken port is an error, never a move to the next one.

| Port | Used by                                             |
| ---- | --------------------------------------------------- |
| 5177 | `npm run dev` (and `npm run record`)                |
| 5178 | `npm run e2e`: its own dev server                   |
| 5179 | `npm run e2e`: its own production build (`preview`) |

Gun Hands uses 5173, Splat Attack 5174–5176 and Iron Swarm 5180–5182.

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
npm run record -- [out.webm]      # video of a whole Day 1 course; needs `npm run dev` running
```

`npm run e2e` starts its own servers on 5178 and 5179 and never reuses a running one, so it always tests Saddle Shot. Each test leaves `test-results/<test>/video.webm`, and `npx playwright show-report` opens the report. Tests read game state through `window.__GAME__` (dev builds only) and fail on any page or console error. Wait on state or frames with the helpers in `e2e/support.js` (`waitForScene`, `waitFrames`), never on the clock; `openGame` opens the game and collects errors, `openGame(page, '/?seed=2026')` rides a known course, `startCourse` goes from Title into the Day 1 course, `steerTo` steers the rider to an x, `clickButton` clicks a scene's button with the mouse and `openPause` opens Pause. Tests block the browser's own focus changes (`ignoreWindowBlur`); `blurWindow` sends one on purpose (`e2e/focus.spec.js`), which opens Pause in a ride, and `focusWindow` sends focus back so later rides in the test don't start paused. `loadAimHelpers`, `nextTarget` and `shootAt` shoot at targets with real key presses. `e2e/fullflow.spec.js` walks every screen from Title to the end screen and PLAY AGAIN. `e2e/playthrough.spec.js` plays a whole Day 1 course on a fixed seed to the end screen and back into a new course, and loses the last horseshoe. `e2e/production.spec.js` checks the production build: no `window.__GAME__`, `T` and `G` do nothing, and the plain version label. `e2e/touch.spec.js` and `e2e/layout.spec.js` run in the `mobile-portrait` (390×844) and `mobile-landscape` (844×390) projects on an emulated phone with touch (SS-16): `touchDown` / `touchMove` / `touchUp` press, move and lift several fingers at once through real touch events, `tap` and `tapButton` tap, `startCourseByTouch` taps from Title into a course, and `rotate` turns the phone.

`npm run record` plays Title → the Day 1 intro → the whole Day 1 course on a fixed seed at Trot (with a pause on the way) → the end screen, and writes `videos/<timestamp>.webm`, plus an `.mp4` when ffmpeg is installed. The rider is driven through real key presses by the test autopilot (`tests/core/autopilot.js`), which steers around obstacles, jumps and shoots at targets. Set `URL` to record another server.

GitHub Actions runs check, build and e2e on every push and pull request; a failed run keeps its report and videos for 14 days.

## Layout

```
src/main.js                Phaser.Game config (960×540 or portrait 360×640–780, FIT, pixelArt, 4 touches, no physics)
src/config/                tunables: rules (engine), display, course playfield, flow, layout, controls, view (drawing only), sound
src/core/                  the pure engine: rng, input, rider, world, engine (no Phaser)
src/util/fixedStep.js      frame time → whole 60 Hz engine ticks
src/input/                 keys and touch → one engine input mask per tick (keyboard.js, touch.js), and the Phaser glue (bindKeyboard.js)
src/view/                  the course view: camera maths, ground, objects, rider, arrows and marks, aim, popups
src/layout/                the screen in use and its layout (layout.js), following the window (screenWatcher.js), scenes re-placing (followLayout.js)
src/assets/manifest.js     every graphic, plus validate()
src/assets/placeholders.js generated stand-ins for missing art
src/assets/img/            david's PNGs go here
src/assets/sfx/            the sound effects (WAV), made with the arcade-sfx MCP
src/audio/                 sound: events → sounds, hoofbeats, mute memory and the player
src/scenes/                Boot → Preload → Title → CourseIntro → Course (+ UI) → BonusRange → Tally → GameOver, Pause
tests/                     unit tests
e2e/                       browser tests (Playwright) and their helpers
scripts/                   record and release scripts
ASSETS.md                  the art spec
assets-src/sfx/            the sound library the WAVs are exported from
PLAN.md                    the overall plan
openspec/                  specs and changes
```

## Controls

| Action            | Keys     |
| ----------------- | -------- |
| Steer             | A/D, ←/→ |
| Spur / rein       | W/↑, S/↓ |
| Draw left (hold)  | J        |
| Draw right (hold) | K        |
| Jump              | Space    |
| Pause             | Esc      |
| Sound on / off    | M        |

**Touch** (SS-16): a thumb stick on the left (touch down anywhere in the steer zone and drag: sideways steers, up spurs, down reins; to change pace again, come back toward the middle and push again), hold-to-draw **L** and **R** buttons and a **jump** button on the right, and a pause button. Several fingers count at once, and a touch keeps what it holds if it slides off its button. Touch presses virtual keys (`CONTROLS.touch`) in the same input as the keyboard, so it makes the same masks, taps and double taps, and records and replays don't change. The thumb-stick thresholds are `CONTROLS.stick`. The touch logic is pure (`src/input/touch.js`); `src/ui/TouchControls.js` draws it in the HUD. Touch controls show only on phones and tablets (a finger as the primary pointer, or once the screen is touched), in either orientation. A desktop browser shows only the pause button, which also takes a mouse click; in a narrow desktop window the portrait strip stays empty.

**Screens** (SS-16): a window at least as wide as it is tall gets landscape 960×540, with the HUD in the side panels. A taller window gets portrait, 360 wide and 640–780 tall, with the HUD in a top bar, the 352 px playfield at 1× and the touch controls in a strip below it. Turning the phone switches screens without restarting anything. A running course or Bonus Range opens the pause menu, and every screen moves to its new positions. The page keeps the game inside the safe-area insets and doesn't scroll, zoom, select text or show a long-press menu.

Keys are matched by position (`KeyboardEvent.code`), from the table in `src/config/controls.js`. `src/input/keyboard.js` turns them into one engine input mask per tick: a tap shorter than a tick still counts, a press that would run into the previous tick's (a quick double tap) waits one tick so the engine sees both, auto-repeat doesn't, and two keys for one action act as one. Every held key and touch is let go when Pause opens or the window loses focus or is hidden, so nothing sticks; a key or touch still down afterwards acts only once pressed again (a draw held through a focus loss is released, and fires if it was long enough, once the game is resumed). Arrow keys and Space don't scroll the page. The temporary Q/E draw keys from SS-6 are gone.

## Playing a course

Title → Day 1 intro → the course → Bonus Range → Tally → the next day's intro … → the end screen (SS-9, SS-12, SS-13, SS-15):

- **Course intro:** DAY n of 7 and that day's rules hint (`FLOW.introHints`, one per day), then the course after `FLOW.introMs` or on Enter, Space or a click.

- **HUD:** the side panels (the top bar in portrait) show the day (RANGE in a Bonus Range, with its countdown), the run score, horseshoes, arrows in the quiver with its icon (EMPTY after a dry draw), the pace with its icon, the crowd and the draw meter (`DRAW L` / `DRAW R` and a bar that fills to full draw; plain `DRAW` and empty otherwise), read from the engine and the tournament every frame. The draw meter and the one above the rider read the same `drawReadout` (`src/view/labels.js`).
- **Popups:** a hit floats `+points` with `RING r` under it (and ` ×c` when the arrow was fired at a crowd multiplier above ×1), then DEAD CENTER when it applies.
- **Pause:** Esc (or the touch pause button) opens the pause menu: RESUME (or Esc again), RESTART (abandons the run for a new Day 1 on a new run seed) and QUIT (to the title). The game also pauses itself when the window loses focus or the page is hidden during a ride, and a ride that starts while the player is away (the intro moved on by itself) opens paused before its first tick (`src/input/presence.js`). Turning the phone between portrait and landscape during a ride pauses it too. The range's intro card doesn't pause. A run abandoned with RESTART or QUIT records nothing.
- **The end of a course:** a course ends at its finish banner (`tile_finish`), where the rider stops, or when the last horseshoe is lost. Once the last arrows have landed (and the crash has played out), after `FLOW.endDelayMs`, the day is ended in the tournament: a finished day goes on to its Bonus Range, then the Tally (day score, clean course, bonus range, range finish, run score), then the next day's intro. `courseOutcome`, `afterCourse` and `afterRange` in `src/util/runFlow.js` decide when and where. Course and Bonus Range share `src/scenes/RideScene.js`.
- **The end screen:** GAME OVER (last horseshoe lost) or TOURNAMENT WON (Day 7's Bonus Range over), with the run score, the best line and the breakdown (`endBreakdown` in `src/util/runFlow.js`): a row per day ridden (course score and range points, `-` for a range not ridden) and the run summary (clean courses, ranges finished and, when every ride kept its stats, accuracy, bullseyes, dead centers, crowd peak and pace bonus, totalled as the run record totals them). PLAY AGAIN (or Enter) starts a new tournament; TITLE goes back.
- **Seed:** each tournament gets a new run seed. In dev builds, `?seed=<n>` in the URL fixes it (for example http://localhost:5177/?seed=2026), so tests and recordings ride known courses; production ignores it.
- **Dev keys:** in a course, `T` ends the day as finished with its score and horseshoes so far (clean-course horseshoe included), and `G` ends the run as lost. In a Bonus Range (after START), `T` ends it as finished with the finishing bonus; `G` does nothing. Scenes started straight from the console take `{day, horseshoes, score}` and make a tournament there, e.g. `__GAME__.scene.getScene('Title').scene.start('CourseIntro', {day: 5, horseshoes: 2})`; add `stage: 'range'` and start `BonusRange` to open that day's range.

### Tournament

A run is 7 days on one **run seed** (SS-12), kept in `src/core/tournament.js` as plain data that the scenes pass along. Each day is its course, then (once finished) its Bonus Range; `stage` says which comes next. `createTournament(seed)`; `startDay` / `endDay` give and record the day's course; `startRange` / `endRange` give and record its range, then move on to the next day.

- **Carried between days:** horseshoes and the run score. Each day starts at Trot with a full quiver, an empty crowd meter and a day score of 0; the run score is the day scores plus the ranges' points, so a penalty can't take earlier points.
- **Clean course:** finishing a day with no crash adds a horseshoe, up to `RULES.horseshoes.max` (5).
- **Won or lost:** the end of Day 7's Bonus Range wins; losing the last horseshoe on any day's course loses. A range can't lose the run. No continues.
- **Seed:** every day's course comes from the run seed and the day (`buildCourse`), and each day's engine RNG starts from the run seed mixed with the day (Day 1 starts from the seed itself), so a whole tournament replays from its seed and inputs.

### Bonus Range

After every finished course, Day 7 included, comes that day's **Bonus Range** (SS-13): a short gauntlet packed with targets and jumps.

- **Course:** stitched like a day's course, but from the range table in `src/courses/range.js` and the `range-*` segments (targets one every 3 rows on each verge, pennants, hay and fences, arrow bundles; no moving or penalty objects). It comes from the run seed and the day with its own mix (`buildRange`), so it never changes the day's course. `npm run course -- <day> <seed> --range` prints one.
- **Start:** an intro card (BONUS RANGE, the day, the time limit) holds the ride until START or Enter. The range starts at Trot with a full quiver, an empty crowd meter and a range score of 0.
- **Clock:** `RULES.range.timeTicks` (18 s). A Trot can't reach the end in time and a Canter can, so speed up. When it runs out the range ends (`timeUp`).
- **Crash:** ends the range at once and costs no horseshoe.
- **Scoring:** exactly as on a course (rings, dead center, pace and crowd multipliers). Crossing the finish line in time adds `RULES.range.finishBonus` (200). The range's points (hits plus bonus) go on the day's record next to the day score and into the run score; the Tally shows them as BONUS RANGE and RANGE FINISH.

## Course view

The Course scene runs the engine and hands its state and each tick's events to the pieces in `src/view/`. The pieces only read; nothing they do changes a run.

- **World space and camera:** everything on the course sits at `x = playfield left + x / SUB`, `y = −y / SUB` (riding forward moves up the screen). The main camera scrolls in whole pixels so the rider sits at its pace's height: `layout.course.rider.{trot,canter,gallop}.bottom`, all in the bottom third, lower at faster paces to show more ahead. It eases between them (`VIEW.camera.easeMs`) and ignores the jump height. The ground is a grid of tiles in world space, one row per course row, whose rows are reused as they scroll off.
- **Ground (SS-17):** from the edge in: the day's scenery (`scenery` in the day table: lists, village or castle, `VIEW.ground.sceneryColumns` wide), grass, the verge edge, then the trail. Each tile shows a variant picked by its column and course row (`src/view/tileHash.js`), so the same spot always looks the same. A Bonus Range uses its day's scenery.
- **Rider:** shows the crash strip, else the draw strip (frame from draw strength), else the shoot strip for `VIEW.rider.shootMs` after a release, else the jump strip in the air, else its pace's strip at `VIEW.rider.frameRate[pace]`. It grows a little in the air and blinks while invulnerable. Its shadow stays on the ground at its normal size.
- **Objects (SS-17):** characters loop their strips at `VIEW.objects.frameRate[kind]`, each from its own start frame. A target cart's wheels turn while it rolls. A swinging target shows the frame for its point in the swing. Chickens and pigs running right-to-left are mirrored. Loops stop at the finish.
- **Effects (SS-17):** a straw puff on a hit, a flash instead on a dead-center hit, and a mud splash on entering mud. They come from engine events only, so a replay shows the same effects.
- **Aim:** while drawing, the meter above the rider fills and shakes with wobble. The `ui_aim_marker` sits where a release now would land (`aimOf`, the engine's own release math), kept on the playfield and dimmed when the shot would land off it, with a ring the size of the wobble.
- **Arrows and marks:** arrows fly with a small drawn arc; each landing leaves a stuck arrow, or a hit mark on a target, kept up to `VIEW.marks`. Hits float their points; missed targets dim; collected bundles vanish.
- **Order:** ground, objects, marks, effects, shadow, rider, arrows, aim, popups (`VIEW.depth`). Objects outside the view (plus `VIEW.cullMargin`) are hidden.
- **Dev hooks:** `scene.view` holds the pieces (for example `view.aim.last` is the last aim drawn), read by the browser tests through `window.__GAME__`.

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
- **Input bits:** `STEER_LEFT 1`, `STEER_RIGHT 2`, `SPUR 4`, `REIN 8`, `DRAW_LEFT 16`, `DRAW_RIGHT 32`, `JUMP 64`. Steering and drawing act while held; spur, rein and jump act on the press. Keyboard, touch and replays all produce these masks.
- **Events:** `paceChanged`, `jumped`, `landed`, `enteredMud`, `crashed`, `respawned`, `outOfHorseshoes`, `finished`, `drawStarted`, `fired`, `drawCancelled`, `dryDraw`, `arrowLanded`, `pickedUp`, `targetHit`, `targetMissed`, each with the tick it happened on. A `targetHit` follows the `arrowLanded` of the arrow that made it.
- **Score:** the state holds `score` and the tile keys of the targets hit (`targetsHit`) and missed (`targetsMissed`), so replays and the fingerprint cover them.
- **Finish:** a course ends at its finish line, the end of its last row (`finishLine(course)` in `src/core/course.js`). On the tick the distance reaches it the state's `finished` turns true and `finished` is emitted. A draw in progress is put away without using an arrow, and from then on input is ignored and nothing moves, as after the last horseshoe, while arrows already in flight still land and score. Once nothing is in flight, every target neither hit nor missed is reported `targetMissed`, so every target of a finished course ends up hit or missed. A run is never both `over` and `finished`.
- **Purity:** `npm run lint` fails if `src/core/`, `src/courses/` or `src/config/rules.js` imports anything outside them (course data never imports the engine), uses a browser or Node global (clock included), uses `Math` beyond `abs`/`floor`/`imul`/`max`/`min`, or writes a non-integer number. All rule values live in `src/config/rules.js`.
- **Rules version:** raise `RULES_VERSION` in `src/config/rules.js` with any change that affects scores or bot behavior. A rules change usually moves the fingerprint of the shared test script; update `SCRIPT_FINGERPRINT` in `tests/core/script.js` on purpose (`tests/core/determinism.test.js` and `e2e/engine.spec.js` both check it).

## Courses

Each day's course is stitched from hand-made **segments** in `src/courses/segments.js`, picked by a seeded RNG from that day's pool in `src/courses/days.js`. `buildCourse(day, seed)` in `src/core/course.js` always gives the same course for the same day and seed, and never touches the run's own random numbers.

A segment is written as ASCII, one 11-character string per 32 px row, **top line first, as on screen** (the rider enters from the bottom). Columns 1–4 and 8–11 are verges, the middle three are the trail:

```js
{
  id: 'hay-left',
  tier: 1, // 0 = calm (no obstacles) ... 4 = dense
  rows: [
    '...........',
    '...........',
    '.T.........', // large target on the left verge
    '...........',
    '...........',
    '....h......', // hay bale in the left lane
    '...........',
    '.........t.', // small target on the right verge
    '...........',
    '...........',
  ],
}
```

| Symbol      | Object                                            | Goes on | Rider                 |
| ----------- | ------------------------------------------------- | ------- | --------------------- |
| `.`         | empty                                             |         |                       |
| `h` `f`     | hay, fence                                        | trail   | jumps it              |
| `b`         | barrel                                            | trail   | steers around         |
| `c`         | cart (2 rows; write it once, on its bottom row)   | trail   | steers around         |
| `q`         | squire with a lance                               | trail   | steers around         |
| `~`         | mud                                               | trail   | rides through, slowed |
| `k`         | loose chicken (moving)                            | trail   | jumps it              |
| `p`         | loose pig (moving)                                | trail   | steers around         |
| `r`         | rival rider (moving)                              | trail   | steers around         |
| `a`         | arrow bundle                                      | trail   | picks it up           |
| `T` `t`     | large, small target butt (scored by rings)        | verge   | shoots it             |
| `P`         | pennant (small, 2 points per ring)                | verge   | shoots it             |
| `S`         | swinging target on a post (moving)                | verge   | shoots it             |
| `C`         | cart target (2 rows, moving; bottom row)          | verge   | shoots it             |
| `R`         | rival carrying a target (moving)                  | verge   | shoots it             |
| `s` `e` `n` | spectator, herald, royal banner (penalty objects) | verge   |                       |

Rules every segment and built course must meet (`validateGrid` in `src/core/courseCheck.js`; distances in `RULES.course`): obstacles and pickups on the trail, targets and penalty objects on the verges, no two objects on one tile, no obstacles on the trail in the first and last 2 rows (so any two segments join), targets on one side at least 3 rows apart, and always a way through: a lane change needs 2 obstacle-free rows in both lanes, and jumps on one route must be at least 5 rows apart. A moving object counts as the tiles in its footprint (below), and its footprint rows must also stay out of the seams. A cart target's column must be clear, inside the segment, for 2 rows beyond each end, and a carried target's from 4 rows below it to 7 rows above (see Special targets).

Day table entries: `length` (rows before the closing calm segment), `pool` (`[id, weight]` pairs; calm entries open, close and break up the course), `maxBusyRun` (busy segments allowed in a row before a calm one), `kinds` (the object kinds allowed that day) and `rival` (how fast that day's rivals ride, `{num, den}` of the rider's ground: ½ on Day 4, ⅗ on Days 5–6, ⅔ on Day 7).

**Difficulty ramp (SS-12):** `tests/core/segments.test.js` builds every day for 200 seeds and fails if a day is not longer than the one before, or has fewer obstacles per 100 rows, fewer moving targets, fewer penalty objects or slower rivals. Check it after changing a pool.

To add or change a segment: edit it, add it to a day's pool, look at it with `npm run course -- <day> <seed>` (prints the course with segment ids and checks it), then `npm test`. Course content is rules content: an edit moves the recorded course fingerprints in `tests/core/course.test.js`, so update them on purpose, and once scores exist, raise `RULES_VERSION`.

## Obstacles

The engine rides the course built for the run's day and seed (`createState(seed, day)`; the course isn't copied into the state). Every tick it checks the rider's hitbox against the obstacles near it (`src/core/obstacles.js`). All the numbers are in `src/config/rules.js` under `obstacles`, `mud`, `crash` and `horseshoes`.

- **Jumpable** (hay, fence, chicken): these crash the rider only while it's on the ground. **Blocking** (barrel, cart, squire, pig, rival): these crash it on the ground or in the air.
- **Mud** caps the forward speed at `RULES.mud.speed` while the rider is on the ground in it, and the speed eases back afterward. Jumping over mud avoids it.
- **A crash** costs a horseshoe and freezes the rider for `crash.ticks`, ignoring input. Then it restarts `crash.respawnRows` rows back, at Trot, in the middle of the nearest lane, and is invulnerable for `crash.safeTicks` and until it's clear of every obstacle. A run starts with 3 horseshoes. Losing the last ends the run (`over`, plus an `outOfHorseshoes` event).
- **Moving objects** are written at the tile where the rider **meets** them. The course builder gives each a direction (`dir`, −1 left or 1 right) from the course's seeded RNG. A rival on an edge lane always cuts in from the middle. Chickens and pigs run sideways across the trail; rivals ride up it at their day's speed (stamped on each rival as `ride` when the course is built; ½ to ⅔ of the rider's pace) and cut one lane across before the rider reaches them. A faster rival stays alongside the rider further past its row, so the collision search (`obstacles.lookRows`, 6 rows) is tested to cover the fastest one. Their position depends only on the rider's distance (`objectPosition`), not on time, so they add nothing to the state and look the same at every pace.
- **Footprints:** each moving kind in `legend.js` lists the tiles it can crash the rider on, relative to its meeting tile (for one moving right; mirrored for left). The checker blocks those tiles: for a segment it uses both directions, and for a built course the direction it was given. A rival's footprint rows come from its speed (5 rows past its row at ⅔); a segment, which belongs to no day, is checked at the fastest speed in the day table. In practice a pig in the middle lane blocks the whole row in a segment, so write pigs in an edge lane. `tests/core/agreement.test.js` rides the real engine down every lane past each moving kind and fails if a crash happens outside the footprint. If you change a speed or a hitbox, run it and update the footprint if needed.

Unit tests can pass their own course as `step`'s third argument. `fixtureCourse(rows)` in `tests/core/helpers.js` builds one from inline ASCII.

## Bow

The bow is engine rules too (`src/core/bow.js`); every number is in `src/config/rules.js` under `bow`, `quiver` and `pickups`.

- **Draw and release:** hold Draw Left or Draw Right (one at a time; both together start nothing) and let go to fire toward that side. A release before `bow.minDrawTicks` cancels and keeps the arrow. While drawing, the other side is ignored.
- **Range:** the arrow flies sideways from the rider, from `bow.minRange` px at the minimum draw to `bow.maxRange` px at full draw (`bow.fullDrawTicks`), linearly. A long shot from the middle of the trail can fly off the playfield.
- **Leading:** an arrow keeps the rider's forward speed at release and flies sideways at a fixed speed, so it lands ahead of where it was fired by speed × flight time. Lead targets, more at a gallop. Pace changes after release don't move it.
- **Wobble:** holding past full draw makes the aim wobble, growing to `bow.wobble.max` px. At release the landing spot is shifted sideways and forward by amounts drawn from the **run's seeded RNG**, so replays match. A clean release draws nothing from it. Any new use of the run RNG must come after the bow in the step, or recorded runs change.
- **Aim prediction:** `aimFor` gives where a release would land before wobble, and the wobble in px; `aimOf(state)` does it for the draw in progress (null when idle or crashing). `buildArrow` starts from the same spot, so a clean release lands exactly there. The course view's aim marker draws it. Reading it never changes the run.
- **Reload:** `bow.reloadTicks` after each shot. Holding a draw bit through the reload starts the next draw as soon as it ends; after a crash or an empty quiver, press again.
- **Quiver:** 12 arrows, never more. With none left, a press reports `dryDraw`. Riding over an arrow bundle adds `pickups.arrowBundle.arrows`, capped at 12. Each bundle is collected once per run (by its tile, in the state's `picked`), even if a crash puts the rider back before it; with a full quiver it's left for later.
- **Landing:** only the landing spot counts; arrows pass over everything in flight. `arrowLanded` gives the spot in course coordinates and `offField`. A landing on a target scores (see Targets); one on a penalty object costs (see Crowd).
- **Crashes:** a crash cancels a draw (the arrow is kept). Arrows in flight still land during a crash and after the run is over.
- **Target spacing** (`course.targetGapRows`, 3) was checked against draw time: at Gallop a shot to the inner verge column plus the reload fits between two targets 3 rows apart; outer targets need a slower pace or a choice.

The temporary keys are Q (draw left) and E (draw right) until the real input layer.

## Targets

Scoring is engine rules too (`src/core/targets.js`); every number is in `src/config/rules.js` under `targets` and `scoring`.

- **Geometry:** a target butt is a circle centered on its tile, `targets.kinds.<kind>.radius` px (16 large, 12 small), split into 10 rings of equal width: 10 at the center down to 1 at the edge.
- **Rings:** an arrow scores the ring its landing spot is in. Distances are compared squared, in integers, so ring lines are exact: a landing exactly on a line scores the higher ring (as in archery), and one exactly on the edge scores 1. Outside every target scores nothing.
- **Dead center:** a landing within `deadCenter` px of the center adds `scoring.deadCenterBonus`.
- **Pace:** points are multiplied by the multiplier for the pace the arrow was **fired** at (`scoring.pace`, Trot ×1, Canter ×3/2, Gallop ×2, rounded down), then by the crowd multiplier it was fired with (see Crowd). Each arrow remembers both, so spurring or the crowd changing after release changes nothing.
- **Several hits:** a target takes any number of arrows and each scores. `targetHit` carries the ring, `deadCenter`, `base` (ring plus bonus), `crowd` (the crowd multiplier) and `points` (after pace and crowd), the landing spot and its offset from the center (`dx`, `dy`) for the hit mark. If an arrow is on two targets the nearer center wins.
- **Misses:** a target with no hits is reported once by `targetMissed` when the rider is `targets.missRows` rows past its center. That distance is chosen so a missed target can never be hit afterwards: not by an arrow still in flight, and not after a crash puts the rider back (`tests/core/targets.test.js` recomputes both bounds from the rules, so retuning ranges, speeds, wobble, radii or the respawn distance can't break it silently).
- **Timing:** arrows that land during a crash, after the run is over or after the finish still score. Misses are only checked while the rider moves, plus once at the end of a finished course for the targets left over.

### Special targets

SS-11 adds four kinds, all in `targets.kinds` (radius, dead center, `value`) with their motion under `targets.swing`, `targets.cart` and `targets.carried`. Each ring scores its number times the kind's `value`; the dead-center bonus isn't multiplied.

- **Pennant** (`P`, from Day 2): still, 8 px radius, `value` 2, so ring 10 is 20 before pace and crowd.
- **Swinging** (`S`, from Day 3): swings toward and away from the rider around its tile center, up to `amplitudePx` (8), once every `periodTicks` (96), from a fixed integer sine table (no `Math.sin`). It runs on the tick, so it keeps swinging during a crash.
- **Cart** (`C`, from Day 4): two rows long, rolls up and down its verge column `travelRows` (2) either way at a steady `speed` (30 px/s), turning at each end. Also on the tick.
- **Carried** (`R`, from Day 5): a rival on the verge carrying a 12 px target. It waits until the rider is `rideRows` (8) short of its row, then rides up the verge at `num/den` (1/2) of the rider's speed, so the rider meets it at its written row and passes it. It runs on the rider's distance, like the rival obstacle, and never crashes the rider.

A moving target is scored where it is **on the landing tick** (`targetCenter(object, {tick, distance})`), so the player has to lead it; `targetHit.dx`/`dy` are from that center, and the hit mark rides with the target. The course builder gives swinging and cart targets a seeded `phase`, drawn after every direction so courses without special targets are unchanged. Each kind's miss line is `missRows` past the farthest its center reaches (for a carrier, where its center is `missRows` behind the rider), and the same out-of-reach check covers them.

## Crowd

The Crowd is engine rules too (`src/core/crowd.js`); every number is in `src/config/rules.js` under `crowd`. The run state's `crowd` holds `meter`, `volley` and `peak`.

- **Meter:** each target hit in ring `crowd.innerRing` (5) or better adds 1, up to `crowd.full` (12). Outer-ring hits leave it alone.
- **Multiplier:** ×(1 + meter / `levelEvery`), rounded down, up to ×5: ×1 at 0–2, ×2 at 3–5, ×3 at 6–8, ×4 at 9–11, ×5 at 12. It is taken when the arrow is **released** (stored on the arrow, like the pace), so hits landing meanwhile don't change an arrow's points. `peak` keeps the highest multiplier reached, for the tally (SS-14).
- **Drops:** a crash (`drops.crash`, 6) and a penalty object hit each lower the meter, never below 0. Missed targets leave it alone.
- **Penalty objects:** spectators, heralds and royal banners on the verges are circles of `penalties.<kind>.radius` px around their tile center. An arrow landing in one, and on no target, costs `points` (the score never goes below 0; `penaltyHit.points` is what it actually took) and `drop` meter: 20/3 for a spectator, 30/6 for a herald, 50/12 (the whole meter) for a royal banner. A target under the same spot wins.
- **Royal Volley:** the meter reaching full calls one (`volleyReady`). The next release that fires sends three arrows, `volley.spreadPx` px behind, on and ahead of the aimed spot, for one arrow from the quiver (`fired.volley`), all at the crowd multiplier of the moment (×5). Firing it drops the meter to `volley.meterAfter` (6, ×3). A ready volley stays ready through misses, crashes and cancelled draws until fired; reaching full again while one is ready doesn't call another.
- **Events:** `crowdChanged` (from, to, multiplier, reason: hit, crash, penalty or volley) follows the event that caused it in the same tick; `volleyReady` follows the `crowdChanged` that filled the meter.

## Simulation

`npm run sim` (SS-12) rides, in Node, every day and every day's Bonus Range from a fresh start, and whole tournaments (ranges included), with the **balancing bot** in `src/sim/autopilot.js` (`skill: 'player'`, SS-18; the game never imports it). `--seeds n` (default 100) and `--start seed` (default 1) choose consecutive seeds, so the same arguments always print the same report:

- **Each day from a fresh start,** at the day's reference pace from `src/config/balance.js` (Trot on Days 1–2, Canter on Days 3–7): finish rate, the median time of the rides that finished (`-` when none did), average crashes, accuracy (targets hit out of targets on the course) and the score's 10th percentile, median and 90th percentile.
- **Each Bonus Range from a fresh start** (SS-13; the bot rides ranges at Canter to beat the clock): how often it finished in time, how often it ended on a crash, accuracy, and the range points' spread (hits plus any finishing bonus).
- **Whole tournaments:** how many runs were lost on each day, the win rate and the run score spread.

It exits with an error naming the day (and `range` for a Bonus Range) and seed if a ride throws or runs past 36 000 ticks.

**The balancing bot** rides like a careful player. It forecasts its plan (a trail column, and whether to jump now) with the engine itself, a jump and its cooldown ahead, and when that would crash it tries the other columns with and without a jump. Moving obstacles are where the engine will have them. To fail as a player does, it has three slips in `PLAYER`, calibrated against playtests: it looks at its plan only every `reactTicks`, presses a decided jump up to `jumpSlop` ticks late, and misses a coming crash `lapsePct` times in 100 until its next look. Its slips come from a hash of the seed and tick, never the run's RNG, and it only presses keys, so its rides are ordinary runs. The whole-course tests and the stored run records keep the simpler **test bot** (the default `skill: 'test'`), which a test pins so the balancing bot can't change it.

**`npm run sim -- --check`** also holds the report to the balance targets in `src/config/balance.js` and exits with an error naming every target missed, each with its value and its target. By default:

- Day 1 takes 60–75 s (at Trot) and Day 7 100–120 s (at Canter), and no day is quicker than the one before.
- Day 1 finishes 40–60% of the time and Day 7 5–20%, and no day finishes more often than the one before.
- A finished Bonus Range's median points are at most half the median score of that day's course.

The targets and reference paces measure the game rather than change it, so editing them needs no `RULES_VERSION` bump. 100 seeds take a few minutes; use `--seeds 20` for quick loops while tuning. The check isn't part of `npm run check` or CI.

## Run records

Every run that ends, won or lost, leaves a **run record** (SS-14): the record format and version, the game version, `rulesVersion`, the run seed, the result, the run score, the ticks played, and for each day its course's and Bonus Range's inputs (one input mask per tick, run-length encoded as `[mask, ticks]`), scores and stats, plus run totals. It holds nothing about the player. Only **recordable** runs get one: a run started from Day 1 whose rides were all ended with the inputs they were played with. The dev keys, the browser-test helpers that edit the engine, and runs started at a later day make a run not recordable.

Stats are counted from the engine's events by `src/core/stats.js`, the same code in the browser and in Node: arrows landed, target hits, accuracy (hits out of arrows landed), bullseyes (ring 10), dead centers, the crowd peak and the pace bonus (the points the pace multiplier added). The Tally shows a day's course stats.

- `npm run replays -- <file>` verifies a record (the game's dev download, or a file from `replays/`): it replays every course and range in Node with this build's engine, recomputes every score, stat, the clean-course horseshoes, the totals, the run score and the result, prints the per-day breakdown, and exits 0 only if everything matches. Otherwise it names the first difference with the claimed and recomputed values. A record for another `rulesVersion` is refused as unverifiable by this build.
- `npm run replays` checks the bot's stored records in `replays/` (the first run lost on Day 2 or later, and the furthest run over seeds 1-500). This is the **rules-version guard**: if a change moves a stored result while `RULES_VERSION` is unchanged, it fails and asks for a bump, and `npm test` fails the same way.
- **Raise `RULES_VERSION`** in `src/config/rules.js` for any change that affects scores, stats, outcomes or the bot, then run `npm run replays -- --generate` (about a minute) to remake the stored records, and add the new score mode to the Arcade catalog (see [High scores](#high-scores)). Scores only compare within one `rulesVersion`.

The guard only sees what the bot does: its runs hit no bullseyes or dead centers, so a change to the dead-center bonus alone won't trip it. Raise the version by hand for those.

## High scores

High scores use **Arcade Scores v1**, the contract every Arcade game (arcade.hernandez.solutions) uses; it is described in the Arcade repo's `docs/high-scores.md`. `src/score/arcadeScores.js` is a copy of the Arcade reference client (`resources/js/scores/client/arcade-scores.js`) and is **never edited here**: to update it, copy it again from the Arcade repo. `npm test` checks the copy is identical when the Arcade repo is at `~/Arcade`. `src/score/scores.js` is the only module that uses it.

- **Slug and mode:** the game is `saddle-shot`, and scores are kept in mode `tournament-r<RULES_VERSION>` (now `tournament-r7`), so scores made under different rules never meet. Bonus Range points are part of the run score; there is no separate mode.
- **What each run records:** at the end of a recordable run, the run score, the game version, `timeMs` (ticks played × 1000 / 60, so pauses and intro cards don't count and a replay can recompute it) and eight whole-number `stats`: `accuracy` (left out when no arrow landed), `bullseyes`, `deadCenters`, `crowdPeak`, `paceBonus`, `days`, `seed` and `rulesVersion`. The full run record is too big for the protocol's `stats`; the last one is kept in `saddle-shot.lastRecord`, and `R` on the end screen saves it as a file in dev builds.
- **Where it goes:** the client stores bests and a queue of runs in `arcade.scores.v1.saddle-shot` and, when the game is framed by its Arcade page, posts the run to that page, which sends it to the leaderboard. Standalone (dev server, tests), runs are only stored. The game makes no network calls and never knows the player.
- **On screen:** the title shows `BEST <n>`, and the end screen shows `NEW BEST` or `BEST <n>`. If storage is blocked or full, there is no best line and nothing else changes.
- **When `RULES_VERSION` rises:** add the new mode to the `modes` of the `saddle-shot` entry in the Arcade catalog (`config/games.php`) in the same release, or the site rejects the new runs. Measure `max_per_second` from these tick-based `timeMs` values.

## Adding art

Name and size the PNG as listed in [ASSETS.md](ASSETS.md), copy it into `src/assets/img/`, and reload (restart `npm run dev` if it isn't picked up). New assets go in both `manifest.js` and `ASSETS.md`; `npm test` fails if they disagree.

`npm run art` (SS-17) shows, for each Art ticket, how many files are in and which are missing. It also lists every problem: a file the manifest doesn't know (usually a misspelling), a file that isn't a PNG, or a size that isn't frame width × frame count by frame height. It exits with an error on any problem, and `npm test` fails the same way. Missing files alone are fine while art is still coming in.

- **Taking an Art ticket's delivery:** download its PNGs to a scratch folder (sources zips aren't committed), look at each one, copy them into `src/assets/img/`, and run `npm run art`. If a file is wrong, ask david to fix it. If the art is right and the spec should change, change `manifest.js`, `ASSETS.md` and the ticket together. Check the files in the game at 1× in both orientations, list them in [ART-LICENSE.md](ART-LICENSE.md), and commit per ticket.
- **Releases need all of it:** from 0.2.0 on, `npm run release:check` refuses to tag while any file is missing or wrong.
- **Testing placeholders:** in `npm run dev`, `?placeholders=key1,key2` keeps those keys as placeholders even when their PNG is in.

## Sound

Sound effects only (SS-19); there's no music. Ride sounds come from the engine's events (`src/audio/sfxFor.js`), so a replay sounds the same and sound never changes a run:

- hoofbeats once per stride, quicker and heavier at each pace, silent in the air and after a crash (`src/audio/hoofbeats.js`, strides in `SOUND.strides`);
- the bow's creak, twang and dry click;
- a thunk by ring band, plus a bell for dead center, and a thud for a miss;
- jump, landing, mud, crash, spur and rein;
- the crowd's cheer (on a multiplier level-up) and groan (after a crash or penalty), the Royal Volley fanfare and the penalty sting;
- pickups, course clear, time up and game over.

Menus tick when the mouse moves onto a button, confirm on a press or Enter, and play a back sound on pausing and leaving.

- **Mute:** press **M** on any screen, or the SOUND button on the title screen and the pause menu. The choice is kept in the browser (`localStorage` key `saddle-shot.sound`).
- **No sound before the first input.** Nothing plays until the first key, click or tap; sounds from before it are dropped, not queued.
- **The player:** everything plays through one player (`src/audio/player.js`, set up in Boot), by key from `SOUND.sounds` in `src/config/sound.js`, each with its volume and an optional minimum gap.
- **Browser tests:** in `npm run dev`, `window.__SOUNDS__` lists every sound started (key, and the engine tick for ride sounds). Browser tests read it, since headless browsers have no audio device.

**Editing the sounds:** the sounds were made with the arcade-sfx MCP. Their editable library is `assets-src/sfx/saddle-shot.sfx.json`.

1. Import that library into the arcade-sfx tool, change or add presets, and export the pack.
2. Save the library JSON back to `assets-src/sfx/`. The `export/` folder is ignored.
3. Copy the WAVs into `src/assets/sfx/`.

A new sound also needs an entry in `SOUND.sounds`; `npm test` fails while the list and the folder disagree.

## Version

`package.json` is the only source; the title screen shows it. Each Dev ticket bumps it and adds a dated `CHANGELOG.md` section (`npm test` fails if they differ). After merging to `master`, `npm run release:check` lists anything wrong; when it says ready, push the annotated tag `v<version>`. For a milestone, `npm run release:archive` then writes `release/saddle-shot-<version>.tar.gz` and its `.sha256` for the GitHub pre-release.

## Workflow

Tracked in the Vikunja project **Saddle Shot** (`SS`). One Dev ticket = one OpenSpec change = one branch: propose → review → apply → archive → tag. Art tickets (SS-21 to SS-28) don't use OpenSpec.

## License

Code is under the [MIT License](LICENSE). Artwork is copyright its artist, david, all rights reserved: see [ART-LICENSE.md](ART-LICENSE.md).
