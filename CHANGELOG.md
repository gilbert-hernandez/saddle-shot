# Changelog

All notable changes to Saddle Shot. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

Versioning is [SemVer](https://semver.org/) 0.x. Each Dev ticket bumps the patch, and the last ticket of a milestone bumps the minor (M1 = 0.1.0, M2 = 0.2.0, M3 = 0.3.0). Ticket numbers (SS-n) refer to the Saddle Shot project in Vikunja.

## [0.2.2] - 2026-12-05

Sound effects (SS-19). Every shot, hit, crash and crowd change can now be heard, with 28 original sounds made with the arcade-sfx MCP. Music is left out for now.

### Added

- **Ride sounds,** played from the engine's events, so runs, recorded inputs, scores and replays are the same with sound on, off or muted:
  - hoofbeats once per stride, quicker at each pace, silent in the air and after a crash;
  - the bow's creak while drawing, its twang on release, and a dry click with an empty quiver;
  - a straw thunk by ring band (1–4, 5–7, 8–10), a bell on top for dead center, and a thud for a miss;
  - jump, landing, mud splash, crash, spur jingle and rein;
  - the crowd cheering on a multiplier level-up and groaning after a crash or penalty hit, the Royal Volley fanfare and a penalty sting;
  - arrow pickups, course clear, time up and game over.
- **Menu sounds:** a tick when the mouse moves onto a button, a confirm on a press or Enter, and a back sound on pausing, QUIT and TITLE.
- **Mute:** M on any screen, or the new SOUND button on the title screen and the pause menu. The choice is remembered in the browser. The controls hint mentions M.
- **No sound before the first input:** nothing plays until the first key, click or tap, and nothing that would have played earlier is played late.
- The sound library (`assets-src/sfx/saddle-shot.sfx.json`) is in the repository, so the sounds can be edited and exported again; README explains how.

### Changed

- `rulesVersion` is unchanged (7): sound doesn't touch the engine.
- Browser tests: the scripted shooter (`shootAt`) lets go of the draw on the exact engine tick its aim is on the target, so slow frames can no longer make a whole Bonus Range miss.

## [0.2.1] - 2026-12-05

Juice and a balancing tool (SS-18). Crashes, dead-center hits and a rising crowd now have weight on screen, obstacle hitboxes fit david's art, and the sim gets a bot that plays like a person, with a check of the balance targets. Tuning the days themselves is left for later.

### Added

- **Screen shake on a crash:** the course view shakes; the HUD stays still.
- **Hit-stop on a dead-center hit:** the ride holds for 80 ms. The held ticks run straight after, so runs, recorded inputs, scores and replays are the same with or without it.
- **Arrow trails:** each arrow in flight leaves a short fading streak along its own path.
- **Crowd cheer:** when the crowd multiplier goes up a level, the spectators cheer twice as fast for a second and the HUD crowd meter flashes.
- **Reduced motion:** shake and hit-stop are skipped while the browser asks for reduced motion (`prefers-reduced-motion`). The trails, cheer and flash still play.
- **A balancing bot for `npm run sim`:** it forecasts its route with the engine itself, so it handles moving obstacles exactly. To fail like a player does, it reacts a third of a second late, presses jumps a little late, sometimes misses a coming crash, doesn't watch the trail while aiming, and lets go of shots a tick late. These slips were calibrated against a Day 1 playtest at Trot (two finishes in five, about 2 crashes a ride). The whole-course tests and stored runs keep the old test bot, and a test pins it.
- **Sim report:** each day is ridden at its reference pace (Trot on Days 1–2, Canter on Days 3–7) and shows its median time.
- **`npm run sim -- --check`:** it holds the report to the balance targets in `src/config/balance.js` and names every target missed:
  - times: Day 1 60–75 s, Day 7 100–120 s, never falling
  - finish rates: Day 1 40–60%, Day 7 5–20%, never rising
  - a finished Bonus Range worth at most half that day's course

  The targets aren't met yet; tuning the days is deferred.

### Changed

- **Obstacle hitboxes fitted to david's art:** each box sits about 2 px inside what its strip draws, measured over every frame. Hay, fence, mud, squire, pig and rival boxes reached past the art before, so near misses could crash. A unit test reads the PNGs to keep it that way. Obstacles are noticeably more forgiving.
- **The crash animation plays at 8 fps,** as david designed it (was 12).
- **`rulesVersion` 7** (was 6), for the new hitboxes. The stored bot runs were recorded again. The local high-score table starts mode `tournament-r7`, so scores from 0.2.0 no longer show.
- Dust at a gallop is dropped from SS-18: david draws it into the gallop strips.

## [0.2.0] - 2026-12-05

David's art replaces the placeholders (SS-17), the art milestone's release: every graphic in the game, from the rider to the title screen, is now his SS-22 to SS-28 artwork, with animated course objects, impact effects, per-day scenery and a rider shadow.

### Added

- **Delivered art:** all 71 files from SS-22 (archer on horse), SS-23 (targets), SS-24 (obstacles and characters), SS-25 (tournament grounds tileset), SS-26 (arrows, pickups and FX), SS-27 (UI kit) and SS-28 (title, tally and game over) in `src/assets/img/`. ART-LICENSE.md lists them; the artwork is all rights reserved.
- **Art check:** `npm run art` lists each Art ticket's delivered and missing files and any problem: a misspelled name, a file that isn't a PNG, or a strip of the wrong size. From 0.2.0 on `release:check` refuses a release with missing or wrong art. The dev `?placeholders=key1,key2` flag keeps chosen keys as placeholders for tests, and the page's `data-placeholders` attribute shows how many are in use.
- **Animated course objects:** squires, chickens, pigs, rivals, spectators and heralds loop their strips from staggered start frames; a target cart's wheels turn only while it rolls; a swinging target's frame follows its swing, each frame centred on its point of the swing; chickens and pigs running right-to-left are mirrored, and heralds are mirrored on the left-hand verge so they face the trail. Looping strips stop at the finish.
- **Impact effects:** a straw puff where an arrow hits, a flash on a dead-centre hit and a mud splash at the rider, played from the ride's events, so a replay shows the same effects.
- **Scenery and tile variants:** the ground is a grid of tiles tied to the course rows. Each day has a scenery (Days 1–2 the lists, 3–4 the village, 5–7 the castle; a Bonus Range uses its day's), laid out per column from the edge of the screen in (`VIEW.ground.scenery`: grass and the barrier; thatched eaves and the fenced lane; the castle wall and flagstones or gravel), with edge pieces mirrored on the other side. Every tile picks a stable variant by its column and row.
- **Rider shadow:** `ss_rider_archer_shadow.png` stays on the ground while the rider lifts during a jump.

### Changed

- **Text on the art:** text on david's parchment (HUD panels, Tally and end panels, buttons) is in ink from his palette (`FLOW.ink`); the Tally and end headings are cream with an ink outline, centred on the panels' ribbons; text over the title art has an ink outline. Placeholders keep the light colours.
- The touch replay browser test holds its draws for engine ticks rather than frames, since frames are slower with the real art in headless WebGL.
- **`rulesVersion` stays 6**: nothing here changes a score.

## [0.1.7] - 2026-12-04

Touch controls and portrait/landscape layouts (SS-16): the game plays on a phone by touch alone, held upright or on its side, and switches between the two without restarting.

### Added

- **Touch controls:** a thumb stick on the left (drag sideways to steer, up to spur, down to rein; come back toward the middle to change pace again), hold-to-draw L and R buttons and a jump button on the right, and a pause button. Several fingers count at once, and a touch keeps its draw or steering if it slides off. Touch presses virtual keys (`CONTROLS.touch`) in the same input as the keyboard, so masks, taps, double taps, records and replays are unchanged. The logic is pure and unit-tested (`src/input/touch.js`); `src/ui/TouchControls.js` draws it in the HUD. The stick and the L, R and jump buttons show only on phones and tablets (`src/input/touchDevice.js`); the pause button shows everywhere and also takes a mouse click.
- **Portrait screen:** 360 wide and 640–780 tall (following the window's shape), with the HUD in a 104 px top bar, the 352 px playfield at 1×, and a 160 px touch strip. Every scene has portrait positions in `src/config/layout.js`.
- **Switching orientation while playing:** `src/layout/screenWatcher.js` follows the window, resizes the game and announces the new layout; every scene re-places its objects through `followLayout` instead of restarting, so timers keep running and the end screen records once. A ride draws through a camera fitted to the playfield. Turning the phone during a ride opens the pause menu; a portrait height change alone (a browser bar) doesn't.
- **Phone-ready page:** `viewport-fit=cover`, the game kept inside the safe-area insets, and no page scroll, pinch or double-tap zoom, text selection or long-press menu.
- **Asset rows** (placeholders until delivered): `ss_ui_touch_pad.png`, `ss_ui_touch_knob.png`, `ss_ui_top_bar.png`, `ss_ui_touch_bar.png` (SS-27); `ss_ui_logo_small.png`, `ss_ui_title_bg_portrait.png`, `ss_ui_tally_panel_portrait.png`, `ss_ui_gameover_panel_portrait.png` (SS-28).
- **Tests:** the touch tracker and stick, the touch-device flag, the screen watcher, key and touch mixed in one input, portrait layout fits at 640 and 780 tall, landscape touch zones clear of the HUD; browser tests in new `mobile-portrait` and `mobile-landscape` projects (`e2e/touch.spec.js`, `e2e/layout.spec.js`) with multi-finger touch helpers, and portrait window sizes in `e2e/display.spec.js`, where a desktop browser in a portrait window shows only the pause button and a click on it pauses.

### Changed

- A second key for an action already held (A then ←, or J then the L button) no longer counts as a new press for one tick.
- The Bonus Range's intro card has its own full-screen camera; `clickButton` in `e2e/support.js` finds the camera that draws a button.
- **`rulesVersion` stays 6**: nothing here changes a score.

## [0.1.6] - 2026-12-03

HUD and game flow (SS-15): the scene loop plays as a finished demo, with a rules hint before each day, a draw meter on the HUD, a full pause menu that also opens on focus loss, popups that show the ring and multiplier, and a breakdown on the end screen.

### Added

- **Course intro hints:** each day's intro shows a one-line rules hint under DAY n of 7 (`FLOW.introHints`, one per day: drawing and firing, pennants and the crowd, swinging targets and penalties, carts and rivals, carried targets, the Gallop multiplier, the final day).
- **HUD draw meter:** `DRAW L` / `DRAW R` and a bar that fills to full draw, plain `DRAW` and empty otherwise. It reads the same `drawReadout` (`src/view/labels.js`) as the meter above the rider, which now uses it too. The quiver and pace rows carry their icons (`ui_icon_arrow`, `ui_icon_pace` by pace).
- **Pause menu RESTART:** abandons the run for a new tournament at the Day 1 intro on a new run seed, recording nothing (like QUIT). Restarting only the current day isn't offered: no continues.
- **Pause on focus loss:** losing window focus or hiding the page during a course or Bonus Range ride opens the pause menu; a ride that starts while the player is away opens paused before its first tick (`src/input/presence.js`, set up at boot). The range's intro card and menus don't pause.
- **Popup ring and multiplier:** a hit floats `+points` with `RING r` under it, plus ` ×c` when the arrow was fired at a crowd multiplier above ×1, then DEAD CENTER when it applies (`popupLines`).
- **End-screen breakdown** (`endBreakdown` in `src/util/runFlow.js`): a row per day ridden (course score, range points or `-`) and the run summary (clean courses, ranges finished, and, when every ride kept its stats, accuracy, bullseyes, dead centers, crowd peak and pace bonus, totalled like the run record). PLAY AGAIN and TITLE sit side by side.
- **Tests:** draw readout, popup lines, the breakdown (loss, win, stats totals, missing stats, rows adding up on bot runs), hints, presence, layout fits (HUD rows, intro hints, end panel, pause menu), and browser tests for RESTART, pausing on blur in a course and a range but not its intro card, a course opening paused, popup lines, the breakdown on both end screens, and a new full-flow walk (`e2e/fullflow.spec.js`). `focusWindow` and the aiming helpers (`loadAimHelpers`, `nextTarget`, `shootAt`) moved into `e2e/support.js`.

### Changed

- **`ss_ui_gameover_panel.png` is now 600×420** (was 400×300) to fit the breakdown (ASSETS.md, SS-28).
- Landscape layout: the intro hint row, RESUME / RESTART / QUIT stacked, HUD rows for the icons and the draw meter, and the larger end panel with its two columns and side-by-side buttons.
- **`rulesVersion` stays 6**: nothing here changes a score.

## [0.1.5] - 2026-11-29

Run records and high scores (SS-14, with SS-29 folded in): every run leaves a record that Node can replay to recompute its score, the Tally breaks a day down, and bests go through Arcade Scores v1.

### Added

- **Tally course stats** between DAY SCORE and CLEAN COURSE: `ACCURACY n%` (`-` when no arrow landed), `BULLSEYES`, `DEAD CENTERS`, `CROWD PEAK xn` and `PACE BONUS`. The Tally layout fits ten lines in its panel.
- **Ride stats** (`src/core/stats.js`) counted from the engine's events: arrows landed, target hits, bullseyes (ring 10), dead centers, crowd peak and pace bonus (a hit's points minus its points at Trot with the same crowd). The engine state, fingerprints and scoring are unchanged.
- **Input recording:** the course and Bonus Range scenes record every tick's input mask, run-length encoded (`src/core/replay.js`), and hand the inputs and stats to the tournament, which keeps them on the day and range records.
- **Run records** (`src/core/record.js`): format `saddle-shot-run` v1 with the game version, `rulesVersion`, seed, result, run score, ticks played, per-day inputs, scores and stats, and run totals. Only recordable runs get one: dev keys, test helpers that edit the engine, and tournaments placed at a later day make a run not recordable.
- **`npm run replays`:** `-- <file>` replays a record in Node and recomputes every score, stat and the result, printing the per-day breakdown and naming the first difference when something doesn't match; records for another `rulesVersion` and malformed records are refused. With no file it checks the bot's stored records in `replays/` (the rules-version guard, also run by `npm test`); `--generate` remakes them after a bump.
- **High scores through Arcade Scores v1:** the Arcade reference client copied unchanged into `src/score/arcadeScores.js` (a test checks it against `~/Arcade`), and `src/score/scores.js`. Bests live in `arcade.scores.v1.saddle-shot` in mode `tournament-r6` (one mode per `rulesVersion`). Each recordable run records its score, the game version, `timeMs` from ticks played and eight whole-number stats, and is posted as `arcade:score` when framed by its Arcade page. The title shows `BEST n`; the end screen shows `NEW BEST` or `BEST n`; blocked or full storage just means no best line.
- **Last run record** kept in `saddle-shot.lastRecord`; in dev builds `R` on the end screen saves it as `saddle-shot-<seed>-<score>.json`.
- **Tests:** stats, the input log and ride replay, recordable tournaments, record building, validation and verification (honest, edited score, edited inputs, cut-short inputs, impossible ranges and days, other rules versions), the stored-record guard, high scores (mode, entry, bests, ties, rules versions, framed and standalone, storage failures), Tally lines and layout, and browser tests for a recorded run that verifies in the page, the best on the title and end screen, a framed run posting to its parent, blocked storage, the Tally stats against the day record, a dev-key run recording nothing, and no record key in production.

### Changed

- `endDay` / `endRange` take an optional `{inputs, stats}`; the tournament has `recordable`. The sim's `rideTournament(seed, {record: true})` makes recordable runs, with its report unchanged.
- `courseOutcome` moved to `src/core/replay.js` (still exported from `src/util/runFlow.js`).
- The engine's lint rules allow `src/config/records.js`, which is import-free like `rules.js`.
- **`rulesVersion` stays 6**: nothing here changes a score.

## [0.1.4] - 2026-11-29

The Bonus Range (SS-13): a short, timed gauntlet of targets and jumps after every course, where a crash is cheap and finishing in time pays.

### Added

- **Bonus Range** after every finished course, Day 7 included: a short course stitched from its own pool, the new `range-*` segments in the range table (`src/courses/range.js`): verge targets one every 3 rows on each side, pennants, hay and fences, arrow bundles, no moving or penalty objects. It's built from the run seed and the day with its own mix (`buildRange` / `rangeFor`), so it never changes the day's course. `npm run course -- <day> <seed> --range` prints one.
- **Clock:** `RULES.range.timeTicks` (18 s). A Trot can't reach the end in time and a Canter can, checked over 200 seeds for every day. When it runs out the range ends with a `timeUp` event; arrows in flight still land and score.
- **Crash ends the range** at once and costs no horseshoe; the rider doesn't respawn.
- **Scoring** is the same as on a course (rings, dead center, pace and crowd multipliers). Crossing the finish line in time adds `RULES.range.finishBonus` (200). The range starts at Trot with a full quiver, an empty crowd meter and a range score of 0.
- **Range points** (hits plus the finishing bonus) go into the run score and on the day's record (`range: {score, finished, timeUp, bonus, points}`), kept apart from the day score.
- **Bonus Range scene:** an intro card (BONUS RANGE, the day, 18 SECONDS, START or Enter) over the waiting range, then the ride with the same controls, views and pause as a course. The HUD shows RANGE in place of the day and a TIME countdown. Dev key `T` ends a range as finished; `G` does nothing there.
- **Tally lines:** BONUS RANGE (the range's points) and RANGE FINISH (`+200` or `NO`) between CLEAN COURSE and RUN SCORE.
- **Sim:** `npm run sim` rides every day's Bonus Range at Canter and reports its finish rate, crash rate, accuracy and points spread; whole tournaments include the ranges. The bot takes a pace to spur up to (Trot by default, so course results are unchanged).
- **Tests:** range building (determinism, checks and kinds over 200 seeds × 7 days, denser targets than any course, length against the clock, courses untouched, fingerprints), the engine's range rules (crash with no horseshoe lost, the clock at Trot and Canter, arrows after time up, the same points as a course, leftover targets, determinism), tournament stages, the sim's range lines, and browser tests for the intro card, the range Tally lines, pause, a crash in a range, G in a range, a ridden Day 1 range carried into Day 2, and all 7 days and ranges to TOURNAMENT WON.

### Changed

- **Tournament:** a finished course moves to its Bonus Range (`stage: 'range'`); `startRange` / `endRange` ride and record it, then move on to the next day. The run is won when Day 7's range ends, not when Day 7's course is finished. A range can never lose the run.
- **`createState(seed, day, {horseshoes, range})`:** `range: true` starts the day's Bonus Range. Course states have no new field, so their fingerprints are what they were.
- **Scenes:** `CourseScene` and `BonusRangeScene` share `RideScene` (fixed step, views, camera, keys, pause, HUD); the HUD and Pause are told which ride they belong to.
- **`rulesVersion` is 6**, because run scores include the ranges and the Day 7 win moved. Day course fingerprints are unchanged; the recorded engine fingerprint changed only through the rules version.
- `npm run record` now rides Day 1's Bonus Range at Canter before the Tally.

## [0.1.3] - 2026-11-29

The tournament (SS-12): seven days on one run seed, with horseshoes and the run score carried from day to day, faster rivals later in the week, and `npm run sim`.

### Added

- **Tournament** (`src/core/tournament.js`): a run is Day 1 to Day 7 on one run seed, kept as plain JSON and passed from scene to scene. Finishing a course goes to the Bonus Range stub, the Tally and the next day's intro; finishing Day 7 wins, and losing the last horseshoe on any day loses. No continues.
- **Carried between days:** horseshoes and the run score. Each day starts at Trot with a full quiver, an empty crowd meter and a day score of 0; the run score is the sum of the day scores, so a penalty can't take earlier days' points.
- **Clean-course horseshoe:** finishing a day with no crash adds a horseshoe, up to `RULES.horseshoes.max` (5).
- **Tally lines:** DAY SCORE, CLEAN COURSE (`+1 HORSESHOE`, `YES` at the cap, or `NO`) and RUN SCORE replace the placeholder lines.
- **Difficulty ramp:** each day in the table has a rival speed (½ on Day 4, ⅗ on Days 5–6, ⅔ on Day 7), stamped on each rival as `ride` when the course is built. A test builds every day for 200 seeds and fails if a day isn't longer than the one before, or has fewer obstacles per 100 rows, moving targets or penalty objects, or slower rivals.
- **`npm run sim`:** the bot (now `src/sim/autopilot.js`, shared with the tests and `npm run record`) rides every day from a fresh start and whole tournaments for 100 seeds (`--seeds`, `--start`) and prints finish rates, crashes, accuracy, score spreads and how far tournaments get. It fails, naming the day and seed, if a ride throws or never ends.
- **Tests:** the tournament (carry-over, clean horseshoe and cap, win, loss, no changes in place), whole tournaments ridden by the bot and their determinism, rival speed and the collision window, rival footprints at every speed, the ramp, the sim report, the HUD horseshoe row, and browser tests for a clean Day 1 carried into Day 2, losing on Day 2 and playing again, and walking all 7 days to TOURNAMENT WON.

### Changed

- **Run seed:** Title and PLAY AGAIN start a new tournament with a new run seed, and every day uses it; in dev builds `?seed=` fixes the run seed. Each day's engine RNG starts from the run seed mixed with the day, so Day 1 is exactly as before and later days draw differently.
- **`createState(seed, day, {horseshoes})`** takes the horseshoes a tournament carries (1 to 5).
- **HUD:** the score is the run score, and there's an icon slot for each of the 5 horseshoes a run can hold.
- **End screen:** GAME OVER or TOURNAMENT WON with the run score. The COURSE COMPLETE screen is gone, because a finished course now leads to the next day. Dev key `T` ends the day as finished (clean-course horseshoe included) and `G` ends the run as lost.
- **Collision window:** `RULES.obstacles.lookRows` is 6 (was 4), so the fastest rival is still found while it overlaps the rider up to 5 rows past its row.
- **Rival footprints** in the course checks come from each rival's speed; a lone segment is checked at the fastest. `rival-cut` and `rival-gauntlet` each gained a clear row above their last rival to stay passable at ⅔.
- **`rulesVersion` is 5**, because rival speeds and the later days' random draws changed. Course fingerprints for Days 4–7 changed; Days 1–3 did not. The recorded engine fingerprint changed only through the rules version.
- `npm run record` now rides Day 1 through the Bonus Range and Tally to the Day 2 intro.

## [0.1.2] - 2026-11-28

Special targets (SS-11): pennants that pay double, and swinging, cart-mounted and rider-carried targets the player has to lead.

### Added

- **Pennant** (`P`): a small still target (8 px radius) worth 2 points per ring, so ring 10 is 20 before pace and crowd. The dead-center bonus isn't doubled.
- **Swinging target** (`S`): swings toward and away from the rider around its tile center, up to 8 px, once every 96 ticks, from a fixed integer sine table. It runs on the tick, so it keeps swinging during a crash.
- **Cart target** (`C`, two rows): rolls up and down its verge column 2 rows either way at 30 px/s, turning at each end. Also on the tick.
- **Rider-carried target** (`R`): a rival on the verge carrying a 12 px target. It waits until the rider is 8 rows short, then rides up the verge at half the rider's speed, so the rider meets it at its written row and passes it. It never crashes the rider.
- **Scoring at impact:** a moving target is scored where it is on the tick the arrow lands (`targetCenter(object, {tick, distance})`), with the same rings, bonus, pace and crowd rules. Each kind has a miss line past the farthest its center reaches, and the out-of-reach check covers all of them.
- **Course building:** swinging and cart targets get a seeded `phase`, drawn after every direction, so courses without special targets are built exactly as before. The course checks keep a cart's stretch and a carrier's ride inside their segment and clear of other objects.
- **Segments and days:** `pennant-lists`, `swing-posts`, `cart-verge` and `carrier-ride`. Pennants join from Day 2, swinging targets from Day 3, carts from Day 4 and carriers from Day 5.
- **View:** the new targets use the existing `target_pennant`, `target_swing` and `target_cart` placeholders; a carrier is the rival sprite with a small butt on it. Moving targets follow the engine each frame, and hit marks on them ride along.
- **Tests:** special targets in isolation and in the engine (`tests/core/specialTargets.test.js`), course checks, phases and the day table; a determinism test with one of each special target; the whole-course playthroughs now cover Days 2–7 and hit every special kind; browser tests (`e2e/special-targets.spec.js`) for a pennant and a rider-carried target.

### Changed

- **Kind values:** every target kind has a `value`; a hit's `base` is ring × value plus any dead-center bonus (1 for butts, so their scores are unchanged).
- **`rulesVersion` is 4**, because scores and the test autopilot's behavior changed. Course fingerprints for Days 2–7 changed; Day 1's did not. The recorded engine fingerprint changed only through the rules version.
- The test autopilot now times each draw so the shot lands on its target, leading moving ones.

## [0.1.1] - 2026-11-28

The Crowd (SS-10), the game's signature mechanic: accuracy builds a score multiplier, mistakes and stray arrows near the crowd cost it, and a full meter earns a Royal Volley. First ticket of milestone M2 Tournament.

### Added

- **Crowd meter:** each target hit in ring 5 or better adds 1 to the meter (0–12). The meter sets a **crowd multiplier** from ×1 to ×5 (a step every 3). Outer-ring hits leave it alone. The run state gains `crowd: {meter, volley, peak}`; `peak` is the highest multiplier reached, for the tally later.
- **Drops:** a crash (6) and a penalty object hit each lower the meter, never below 0. Missed targets leave it alone.
- **Penalty objects:** an arrow landing on a spectator, herald or royal banner (and on no target) costs 20, 30 or 50 points (the score never goes below 0) and 3, 6 or 12 meter. A target under the same spot wins.
- **Royal Volley:** a full meter calls one. The next release fires three arrows (on the aimed spot and 16 px behind and ahead of it) for one arrow from the quiver, all at ×5, and then the meter falls to 6 (×3). A called volley stays ready until fired.
- **Events:** `crowdChanged` (from, to, multiplier, reason), `volleyReady` and `penaltyHit` (kind, tile, points lost, spot). `fired` reports `volley`, and `targetHit` reports the `crowd` multiplier it scored with.
- **HUD:** `CROWD ×n`, a crowd meter bar (the `ui_crowd_frame` / `ui_crowd_fill` placeholders, filled to the meter) and a blinking `ROYAL VOLLEY` while one is ready.
- **Popups:** a penalty hit floats `-N` in red above the object. A called volley plays the `fx_volley` flourish over the rider and floats `ROYAL VOLLEY!`.
- **Tests:** crowd rules in isolation (`tests/core/crowd.test.js`) and in the engine (`tests/core/crowdEngine.test.js`: build-up, drops, penalties, score floor, event order, release-time multiplier, the volley's arrows and spread, replays); the Day 1 playthrough now also checks the meter stays in range and every score change is a hit or a penalty; browser tests (`e2e/crowd.spec.js`) for calling and firing a Royal Volley and for shooting a spectator.

### Changed

- **Points** are ring points plus any dead-center bonus, times the pace multiplier (rounded down), times the crowd multiplier the arrow was released with. Arrows now carry `crowd` as well as `pace`.
- **`rulesVersion` is 3**, because scores changed. The recorded engine fingerprint changed; course fingerprints did not.
- All crowd numbers live in `RULES.crowd` (starting values; tuned in SS-18).

## [0.1.0] - 2026-11-28

First playable (SS-9): one course from the title screen to a score and back. Ends milestone M1 Core.

### Added

- **Finish line:** a course now ends at the end of its last row. On reaching it the run is `finished` (new state field and `finished` event). A draw in progress is put away without using an arrow, the rider comes to rest on the line, and nothing moves after that, while arrows already in flight still land and score. Once nothing is left in flight, every target neither hit nor missed is reported missed, so every target of a finished course ends up hit or missed.
- **Finish banner** across the trail, from the new `tile_finish` asset (SS-25).
- **End screen:** when a course is finished, or the last horseshoe is lost, and the last arrows have landed, the end screen opens a second later with COURSE COMPLETE or GAME OVER and the run's final score. PLAY AGAIN (or Enter) starts a new Day 1, and TITLE goes back to the title.
- **HUD pace:** the HUD shows TROT, CANTER or GALLOP next to the score, arrows and horseshoes, all read from the engine.
- **`?seed=<n>`** in the page URL fixes the course seed in dev builds, so tests and recordings ride a known course. Production ignores it.
- **Whole-course tests:** a Node test rides Day 1 on fixed seeds with a simple test autopilot (`tests/core/autopilot.js`) and checks that crashes, pickups, hits, misses and finishes all happen, that the score is exactly the sum of the hits, and that Day 1 takes 60–120 s at Trot. A browser test (`e2e/playthrough.spec.js`) plays a whole course to the end screen and back into a new one, and another loses the last horseshoe.

### Changed

- **`rulesVersion` is 2**, because runs now end. The recorded engine fingerprint changed; course fingerprints did not.
- `npm run record` now plays the whole Day 1 course on a fixed seed, driven by the autopilot through real key presses, and ends on the end screen.
- The end screen takes the result and score (`{result, score, day}`) instead of `{won}`. The temporary game-over hookup in the Course scene is gone. The dev `G` key now passes the run's score.

### Removed

- The stub crowd text and crowd meter frame on the HUD (the crowd arrives in SS-10). The dev-only label in the playfield now shows only MUD.

## [0.0.8] - 2026-11-28

### Added

- **Course view** (SS-8): the course is drawn in world space under a camera that follows the engine's distance. The rider sits in the lower third, lower at faster paces (Trot, Canter, Gallop) so more of the course ahead shows, and the camera eases between those heights. A jump lifts the rider, not the camera. The drawing lives in small pieces under `src/view/` that only read the engine.
- **Aim marker:** while drawing, a marker shows where a release now would land, forward drift included. A ring around it shows how far the wobble may move the shot. It comes from the engine's own release math (`aimOf`), so a clean release lands exactly where the marker says, one tick of riding aside. New asset `ui_aim_marker` (SS-27).
- **Rider animation from state:** each pace plays its own strip at its own speed, and the rider shows the jump strip in the air, the draw strip while drawing, the shoot strip just after a release, and the crash strip in a crash.
- **Keyboard input layer** (`src/input/`): keys map to engine input by key position from `src/config/controls.js`. A tap shorter than a tick still counts, and a quick second press waits a tick so the engine sees both. Every held key is let go when Pause opens or the window loses focus. Arrow keys and Space don't scroll the page.
- A browser smoke test for the view (`e2e/course-view.spec.js`), and unit tests for the key layer, the camera maths and the aim prediction.

### Changed

- **Draw keys are J (left) and K (right).** The temporary Q and E keys from SS-6 are gone.
- `CourseScene` is now just the loop: input, fixed step, events to the view. The drawing-only numbers moved to `src/config/view.js`, and `layout.course.rider` now has one height per pace. Engine and course fingerprints are unchanged, and `rulesVersion` stays 1.

## [0.0.7] - 2026-11-28

### Added

- **Target scoring** (SS-7): an arrow that lands on a target butt scores by how close it is to the center. Each butt has 10 evenly spaced rings worth 10 (center) down to 1 (edge); a landing exactly on a ring line scores the higher ring, as in archery. Large butts have a 16 px radius, small ones 12 px. A landing in the small dead-center core adds a 5-point bonus. Landing anywhere else scores nothing.
- **Pace multiplier:** points are multiplied by the pace the arrow was fired at: Trot ×1, Canter ×1.5, Gallop ×2, rounded down. Each arrow remembers its pace, so spurring after a shot changes nothing.
- **Several arrows per target:** a target takes any number of arrows, and each one scores and leaves a hit mark where it landed.
- **Missed targets:** a target passed without a hit is reported once (`targetMissed`) when the rider is 6 rows past it. That's far enough that a missed target can never be hit afterwards, even by an arrow still in flight or after a crash puts the rider back, and a test recomputes this from the rules.
- New events `targetHit` (ring, dead center, points, landing spot and offset from the center) and `targetMissed`. The run state holds `score` and the targets hit and missed. Arrows that land during a crash or after the run is over still score. The numbers are in `src/config/rules.js` under `targets` and `scoring`.
- The course screen shows a hit mark where each arrow lands on a target, floats its points (and `DEAD CENTER`) above it, and dims missed targets; the HUD score follows the engine (temporary until SS-8 and SS-15).

### Changed

- `pickupKey` is now `tileKey`, since targets use it too. The engine's recorded fingerprint changed on purpose (the state has new fields); `rulesVersion` stays 1 because nothing is recorded or compared yet.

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
