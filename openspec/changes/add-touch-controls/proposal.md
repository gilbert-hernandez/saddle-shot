# Proposal

## Why

Vikunja: **SS-16** (Touch controls + portrait/landscape layouts). Target version: **0.1.7** (patch bump). The game is meant to be playable on a phone by touch alone, in portrait and landscape (PLAN.md). So far it is keyboard only and always 960×540. The pieces are prepared but not used: `SCREENS.portrait` and `screenFor()` exist, the input mask was designed so "touch can OR its own mask in", and the manifest already has the touch button sheets (`ui_touch_draw_left/right`, `ui_touch_jump`, `ui_touch_pause`). What's still missing from the ticket's acceptance criteria:

- No touch input during a ride: no steering or pace by thumb, and no draw, jump or pause buttons.
- No portrait screen. A phone held upright shows a small letterboxed 960×540 game.
- No switching between orientations while the game runs.
- The page isn't set up for phones: no safe-area handling, and a pinch, double tap or drag can zoom or scroll the page.
- No browser tests with mobile viewports.

## What Changes

- **Touch controls in a ride.**
  - A thumb stick on the left: touch down anywhere in the steer zone, then drag. Sideways past a dead zone steers left or right. Up past a threshold spurs and down past it reins; to change pace again, the thumb comes back toward the middle and pushes again. The stick is centered where the thumb first touched, and keeps working if the thumb drifts out of the zone.
  - On the right, hold-to-draw **L** and **R** buttons (hold to draw, let go to fire), and a **jump** button. A **pause** button opens the pause menu, as Esc does.
  - Several touches at once (steer + draw + jump) all count.
  - Touch feeds the same input object as the keyboard, as extra virtual keys. The engine gets the same per-tick masks, with the same tap and double-tap handling, so rules, records and replays don't change. Keys and touch can be mixed; two sources for one bit act as one.
  - Pausing, focus loss and a hidden page let go of every touch as well as every key.
  - Touch controls are drawn only on phones and tablets (a finger as the primary pointer, or once the screen is touched), in either orientation. A desktop browser shows only the pause button (a click works too), and a narrow desktop window leaves the portrait strip empty.
- **Portrait screen (360 wide, 640–780 tall).** The 352 px playfield sits at 1× in the middle. The HUD moves to a top bar above it and the touch controls to a strip below it. Every scene gets portrait positions: Preload, Title, course intro, Pause, Bonus Range card, Tally and end screen. Portrait versions of the panels that are wider than 360 px are added to the manifest and ASSETS.md.
- **Landscape keeps 960×540 with the HUD in the side panels.** On touch devices, the steer zone and buttons sit in the lower parts of the side panels, below the HUD rows.
- **Switching orientation without restarting.** The game picks its screen from the window's shape (`screenFor`) and changes the game size when the orientation or the portrait height changes. Every scene moves its objects to the new layout in place. A course keeps its engine state, tick, score and recording. Rotating during a running ride opens the pause menu, since the player's hands leave the screen.
- **Phone-ready page.** `viewport-fit=cover` and the canvas kept inside the safe-area insets. No page scrolling, pinch zoom, double-tap zoom, text selection or long-press menu on the game.
- **Mobile browser tests.** Playwright tests on phone-sized touch viewports in both orientations: a ride steered, spurred, drawn and jumped by touch alone, the pause button, rotation mid-course, the layouts' fit, and the no-scroll / no-zoom page.

## Non-goals

- Final touch button, steer pad, top bar and portrait panel art. Those are david's SS-27 and SS-28 tickets. This change adds manifest keys and placeholders, and ASSETS.md rows.
- Gamepad, tilt or swipe-to-shoot controls. Aim assist or auto-fire on touch.
- Changing rules, scoring, the engine, run records or `RULES_VERSION` (stays 6).
- Remapping controls, left-handed layouts or resizable buttons.
- Fullscreen API, screen orientation lock, PWA install or home-screen icon. Checking on a real phone is SS-17 and SS-20's job; this change checks with emulated mobile viewports and a manual check in device mode.
- Haptics and touch sounds.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `controls`: a new **Touch controls** requirement (stick, buttons, multi-touch, same masks as keys); No stuck keys covers touches; the page doesn't scroll or zoom from touch gestures either.
- `project-setup`: scaling picks landscape 960×540 or portrait 360×(640–780) from the window's shape, switches without restarting, and keeps the canvas inside the safe area; the layout config has positions for both screens.
- `hud`: in portrait the HUD sits in a top bar above the playfield.
- `game-flow`: rotating the screen during a running ride opens the pause menu.
- `browser-testing`: mobile viewport coverage for both orientations, touch play, rotation and the page's touch behavior.

## Impact

- Input: `src/input/touch.js` (pure: stick codes from a drag, a pointer tracker that turns touch downs, moves and ups into virtual key presses and releases), `src/config/controls.js` (virtual touch codes in the key table, stick thresholds), `src/input/keyboard.js` comment (it already does all the mask work).
- Layout: `src/config/layout.js` (portrait positions for every scene, the playfield rectangle, touch control positions in both orientations), `src/layout/layout.js` (current screen held and changed; rider heights resolved against the playfield), a new `src/layout/screenWatcher.js` (window size → screen → `scale.setGameSize`, emits a layout event), `followLayout(scene, place)` helper.
- Scenes: every scene places its objects in a `place(layout)` method, called on create and on each layout change. `RideScene` draws through a camera whose viewport is the playfield rectangle, with world x measured from the playfield's left edge, and opens Pause on a rotation. `UIScene` hosts the new `src/ui/TouchControls.js`, which feeds the ride's input, and has a portrait top bar. Uses of `DISPLAY.width/height` for full-screen overlays switch to the current game size.
- Views: `GroundView` sizes its strips for the tallest playfield; the view pieces take `x0` 0.
- `src/main.js`: start size from `screenFor`, `input.activePointers` for multi-touch. `index.html`: viewport meta, safe-area padding, `touch-action: none`, no overscroll, no selection or callout.
- Assets: manifest and ASSETS.md add `ss_ui_top_bar.png`, `ss_ui_touch_bar.png`, `ss_ui_touch_pad.png`, `ss_ui_touch_knob.png` (SS-27), and `ss_ui_logo_small.png`, `ss_ui_title_bg_portrait.png`, `ss_ui_tally_panel_portrait.png` and `ss_ui_gameover_panel_portrait.png` (SS-28).
- Tests: `tests/touch.test.js` (new), `tests/layout.test.js` (portrait fits at 640 and 780, touch controls clear of the HUD and the playfield, layout switching), `tests/keyboard.test.js` (key and touch mixed), `tests/manifest.test.js`; e2e: a `mobile` Playwright project with touch-enabled portrait and landscape phone viewports, new `e2e/touch.spec.js` and `e2e/layout.spec.js`, `e2e/display.spec.js` updated now that tall windows get portrait.
- Docs: README (touch controls, portrait and landscape), PLAN.md if anything moves, `package.json` 0.1.7, CHANGELOG. No new dependencies.
