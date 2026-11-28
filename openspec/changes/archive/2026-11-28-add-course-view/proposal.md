# Proposal

## Why

Vikunja: **SS-8**. Target version: **0.0.8**. The engine now covers riding, obstacles, the bow and scoring (SS-3 to SS-7), but the Course scene is still the stub that grew one ticket at a time: one 378-line file that maps keys inline, uses the temporary Q/E draw keys, always plays the gallop strip, pins the rider at a fixed screen row, and gives no hint of where an arrow will land. SS-9 (first playable) needs a proper view and input layer to build on, and SS-15 (HUD) and SS-16 (touch) plug into the same pieces. Like the engine before it, the view must only read engine state and events, so replays stay exact.

## What Changes

- **Keyboard input layer.** Keys map to the engine's input bits through a control table in config, by key position: A/D or ←/→ steer · W/↑ spur · S/↓ rein · **J** hold draw left · **K** hold draw right · Space jump · Esc pause. A press shorter than a tick still reaches the engine. Held keys are released when the course pauses or the window loses focus, so no key sticks. Arrow keys and Space don't scroll the page. **BREAKING (dev only):** Q and E no longer draw the bow.
- **Course view split out of the scene.** The rendering moves into small view pieces (ground, course objects, rider, arrows and marks, draw indicator and aim marker, popups) that read engine state and events. The Course scene just runs the fixed step, feeds input in and hands state and events to the view.
- **Camera.** The view scrolls with the engine's distance through a camera. The rider sits in the lower third of the playfield. It sits a little lower at faster paces so more of the course ahead shows, and the camera eases between those heights. The camera never moves during a jump, and it moves only on whole pixels.
- **Rider animation from state.** Trot, Canter and Gallop each play their own strip, at a frame rate set per pace. Jump plays the jump strip, a draw shows the draw strip, a release briefly shows the shoot strip, and a crash plays the crash strip. The jump lift and scale and the invulnerability blink are kept.
- **Draw indicator and aim marker.** The draw meter above the rider fills with draw strength and shakes with wobble, as now. New: while drawing, an **aim marker** shows where a release right now would land, taking the forward drift into account. When the aim wobbles, a ring around the marker shows how far the shot may stray.
- **Everything placeholder-drawn from the manifest:** trail, verges, grass, rider, obstacles, targets, penalty objects, pickups, arrows, stuck-arrow and hit marks. Nothing is drawn with shapes made in code except the aim marker's wobble ring. A new `ui_aim_marker` asset (SS-27) joins the manifest and ASSETS.md.
- **Tests:** unit tests for the key mapping (taps, release on blur and pause, both draws together) and the aim prediction; a Playwright smoke test that opens a course, steers the rider, checks that the camera follows the distance and that J/K draw and show the aim marker; the existing bow and targets browser tests move from Q/E to J/K.

## Non-goals

- No touch controls or portrait layout (SS-16). The input layer turns keys into bits so touch can feed the same masks later.
- No real HUD, intro, tally, game-over flow, or opening Pause on focus loss (SS-15). The temporary game-over hookup and the stub UI scene stay as they are.
- No real art, FX, dust, screen shake or sound (SS-17, SS-18, SS-19, SS-26). Placeholders only.
- No key rebinding or gamepad.
- No engine rule changes: `rulesVersion` stays 1 and the recorded engine and course fingerprints don't change. The aim prediction is a new pure helper the bow's own release math also uses, so the two can't disagree.
- No highlighting of the target the aim marker is over, and no aim assist.

## Capabilities

### New Capabilities
- `controls`: keyboard controls: the key map, taps shorter than a tick, releasing held keys on pause and focus loss, and keys that must not scroll the page. Touch joins it in SS-16.
- `course-view`: how a course is drawn from engine state: the camera and the rider's place on screen, rider animation per state, course objects, arrows and marks, the draw indicator and the aim marker.

### Modified Capabilities
- `bow`: adds an aim prediction. For a draw in progress it tells where a release would land without wobble and how far wobble may move it, and it matches the landing spot of a clean release.

## Impact

- New: `src/config/controls.js` (key table, captured keys), `src/config/view.js` (frame rates, camera easing, mark limits, popup and arc sizes), `src/input/keyboard.js` (keys → per-tick mask, no Phaser), `src/view/` (`camera.js`, `GroundView.js`, `ObjectsView.js`, `RiderView.js`, `ArrowsView.js`, `AimView.js`, `PopupsView.js`), `tests/keyboard.test.js`, `tests/camera.test.js`, `e2e/course-view.spec.js`.
- Changed: `src/scenes/CourseScene.js` (slimmed to loop, input and view wiring), `src/core/bow.js` (`aimFor` used by `buildArrow`), `tests/core/bow.test.js`, `src/config/layout.js` (rider height per pace), `src/assets/manifest.js` and `ASSETS.md` (`ui_aim_marker`), `e2e/bow.spec.js`, `e2e/targets.spec.js` (J/K), README (Controls and Course view sections; layout tree), `package.json` (0.0.8), CHANGELOG.
- No new dependencies. Engine and course fingerprints are unchanged.
