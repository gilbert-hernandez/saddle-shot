# Design

## Context

See proposal.md (Why) for the gaps. The current state that shapes the approach:

- **Input.** `KeyboardInput` (`src/input/keyboard.js`) has no Phaser and no clock. It maps codes to input bits from a table, tracks held codes and taps, and hands out one mask per tick with the double-tap rule (`controls` › Taps reach the engine). `bindKeyboard` feeds it key events and releases everything on `BLUR` / `HIDDEN`. `RideScene` owns one (`this.keyboard`), calls `mask()` once per tick, records the masks, and calls `releaseAll()` in `openPause`.
- **Layout.** `SCREENS` defines landscape 960×540 and portrait 360×(640–780). `screenFor(w, h)` already picks the screen for a window and fits the portrait height. `layoutFor(screen)` throws for portrait, and `currentLayout()` always returns landscape. Each scene reads its positions once in `create`. Text is placed with `addText(scene, {x, y, size})`.
- **Course view.** View pieces get `ctx.x0` (the playfield's left edge on screen, 304) at construction and place everything in world space at `x0 + engine x`. The camera is full screen and only scrolls in y. `anchorFor(pace, layout)` gives the rider's screen y, and the `bottom` values are resolved against the screen height. `GroundView` sizes its strips to `scene.scale.height`.
- **HUD.** `UIScene` is launched over a ride and paused with it. It reads the ride's engine every frame. Its rows sit in the two 304 px side panels.
- **Menus.** `Button` already acts on pointer down then up on it, so menus work with touch as they are. The course intro, Tally and end screen also take a click or tap.
- **Scaling.** `main.js` uses `Phaser.Scale.FIT` at the fixed `DISPLAY` size, centered. `e2e/display.spec.js` checks that the canvas fits and is centered at several window sizes. All of them are landscape-shaped or square.

## Goals / Non-Goals

**Goals:**
- Touch reaches the engine through the existing mask pipeline, so the masks a touch player makes look exactly like a keyboard player's. Records and replays need no change and no new format.
- The touch logic is pure and unit-tested: stick → codes, pointer tracking → presses and releases. The Phaser part only forwards pointer events and draws the buttons.
- One layout source with positions for both screens, checked by unit tests at the smallest and tallest portrait heights.
- A rotation moves things around but never rebuilds or restarts a ride, a menu or the end screen. The end screen in particular must not record twice.

**Non-Goals:**
- No engine, record or `RULES_VERSION` change.
- No art beyond placeholders.
- No change to keyboard behavior.

## Decisions

### 1. Touch as virtual keys in the same input object

`CONTROLS.touch` adds virtual codes to the key table: `TouchSteerLeft`, `TouchSteerRight`, `TouchSpur`, `TouchRein`, `TouchDrawLeft`, `TouchDrawRight`, `TouchJump`, each mapped to its `INPUT` bit. `RideScene` builds its `KeyboardInput` with the merged table. Touch calls the same `press(code)` and `release(code)`. Everything the keyboard already guarantees then holds for touch too:
- A tap shorter than a tick still counts.
- A quick double tap on jump, or spurring twice, reaches the engine as two presses.
- `releaseAll()` on pause, blur and hidden drops touches as well as keys.
- A keyboard key and a touch for the same bit act as one, like two keys for one bit.

The class keeps its name and file to keep the diff small. Its comment is updated to say it takes key and touch codes. One fix was needed: a press of a second code for a bit that is already held (J held, then the L button) doesn't count as a new press. Before, it would have dropped the bit for one tick and fired the draw. That also makes two keys for one bit behave as the `controls` spec already says.

*Alternative: a separate `TouchInput` whose mask is OR'd with the keyboard's each tick.* That duplicates the tap / double-tap logic. ORing two masks also breaks the double-tap rule across sources: a key press while the touch bit was set last tick would be swallowed. Rejected.

### 2. The thumb stick and the pointer tracker are pure

`src/input/touch.js`:

- `stickCodes(dx, dy, stick)` returns the set of virtual codes a drag offset holds. Steering: `TouchSteerLeft` / `TouchSteerRight` when `|dx| > stick.deadZone`. Pace: `TouchSpur` when `dy < -stick.paceAt`, `TouchRein` when `dy > stick.paceAt`. The thresholds are in game pixels, from `CONTROLS.stick`, starting at `deadZone: 10`, `paceAt: 28`, `radius: 40` (the knob is drawn no further than `radius` from the center). Pace codes are *held* codes. The engine acts on the press, so holding the thumb up spurs once, and coming back inside `paceAt` and pushing up again spurs again. This is the same as holding and re-pressing W.
- `createTouchTracker(zones)` is a small state machine keyed by pointer id. `down(id, x, y)` claims the pointer for the first zone that contains the point: the steer zone (the stick is centered at the touch point) or a button (its code). `move(id, x, y)` updates the stick and returns the codes to press and release. `up(id)` releases what that pointer held. Each call returns `{press: string[], release: string[]}`, and the Phaser side forwards those to the input. Two pointers on the same button keep it held until both lift. A pointer keeps its claim when it drifts out of its zone. That keeps the stick working, and a draw is not dropped by a thumb sliding off the button. The tracker also returns the stick center and knob position for drawing.
- The pause button is a zone with no code. The tracker reports `{pause: true}` on its release (on its press, the player's thumb would still be down when the menu shows).

`src/ui/TouchControls.js` (Phaser) lives in `UIScene`. It draws the pad, knob and buttons from manifest keys (frame 1 while held), and forwards `pointerdown`, `pointermove`, `pointerup` and `pointerupoutside` to the tracker. It applies the results to the ride's `keyboard` and calls the ride's `openPause()` for pause. `UIScene` pauses with the ride, so no touch reaches a paused ride. `openPause` calls `releaseAll()`, and the tracker is reset when the UI resumes, so a thumb still down after RESUME acts again only once it lifts and touches again (as keys do). `main.js` sets `input.activePointers: 4` so steer, draw and jump can be held at once. Phaser's default allows only one touch.

**When touch controls show.** Only on phones and tablets, in either orientation: when the browser's primary pointer is coarse (`matchMedia('(pointer: coarse)')`) at boot, or once any touch event is seen. A small `src/input/touchDevice.js` holds that flag. The pause button is the exception: it shows on every device and takes a mouse click too, since it is useful everywhere (the tracker keeps only its zone when the rest is hidden, so clicks elsewhere do nothing). A desktop browser never shows the rest, even in a narrow portrait window, where the strip below the playfield stays empty so the layout doesn't change. A touchscreen laptop has a fine primary pointer, so it shows them only once it is touched. (First built as "portrait always, landscape on touch devices" with `navigator.maxTouchPoints`; changed after the phone check on 2026-12-04, because the controls should only appear where they can be used, and `maxTouchPoints` is also above 0 on touchscreen laptops.)

### 3. Layout: current screen, both orientations, scenes place in place

- `src/layout/layout.js` keeps the **current screen** in module state, starting from `screenFor(window size)` (landscape when there is no window, for unit tests and the sim). `currentLayout()` returns `layoutFor(current)`. `setScreen(screen)` changes it and returns whether anything changed. `layoutFor` now supports portrait.
- `src/layout/screenWatcher.js`, set up once in `BootScene`, listens to window `resize` and `orientationchange` (debounced to one per animation frame). It measures the game's parent element, which is already inside the safe area (decision 6), and computes `screenFor`. When the screen changes, it calls `game.scale.setGameSize(width, height)` and emits `layout` on `game.events` with the new layout. FIT scaling then fits and centers the new size. Inside portrait, a change of height alone (for example a browser bar showing or hiding) also counts as a change, since positions measured from the bottom move.
- `followLayout(scene, place)` in the same folder calls `place(currentLayout())` at once and on every `layout` event while the scene runs, and unsubscribes on `SHUTDOWN`. Each scene's `create` now builds its objects once and positions them only in `place(layout)`: positions, font sizes, the panel key (landscape or portrait panel), and which objects are visible. A small `placeText(text, at)` helper next to `addText` sets position and size. Nothing is destroyed or rebuilt, and no scene restarts. Timers (the course intro's auto-advance, Pause's input delay), button state and the end screen's one-time recording are untouched.
- Full-screen overlays (Pause's dimmer, the Bonus Range card's dimmer) are sized from `layout.screen` in `place`, not from `DISPLAY`.

*Alternative: restart the active scenes with their data on a rotation.* Simple for Title, but it resets timers, and `GameOverScene.create` records the score, so a restart would record twice. Rides would lose their engine state. Rejected.

### 4. The ride draws through a playfield camera

The layout gains `course.playfield: {x, y, width: 352, height}` for both screens: landscape `{304, 0, 352, 540}`, portrait `{4, 104, 352, screen height − 104 − 160}` (in config `{x, y, width, below}`, with the height worked out per screen). `RideScene.place` sets the main camera's viewport to that rectangle. World x is measured from the playfield's left edge (`ctx.x0 = 0` for every view piece). A rotation then moves the camera, and no view piece needs repositioning.

- The rider's per-pace heights (`course.rider.<pace>.bottom`) are resolved against the playfield's height, not the screen's, through a `resolve` step that takes the playfield as its box. `anchorFor` and `cameraScrollY` stay as they are and work in viewport coordinates. Landscape values are unchanged, because its playfield is the full 540 px height. Portrait uses trot 112, canter 92, gallop 72, all inside the bottom third of the smallest portrait playfield (376 px). A layout test enforces that at 640 and 780.
- `frame.view` (used for culling) uses the playfield height. `GroundView` builds its strips for the tallest playfield any screen can have (`tallestPlayfield()`: `max(540, 780 − 104 − 160)`), so a rotation never shows a gap.
- In landscape, nothing changes on screen: the side panels already covered everything outside the playfield.
- The Bonus Range's intro card used to be drawn by the ride's camera, offset by its scroll. With the camera fitted to the playfield, the card gets its own full-screen camera that ignores the ride's objects, while the ride's camera ignores the card. The card is placed in plain screen coordinates and the extra camera is removed at START. `clickButton` in `e2e/support.js` now finds the camera that draws a button.

*Alternative: keep a full-screen camera and move `x0` on rotation.* Every view piece caches `x0` and positions in world space, so a rotation would have to rebuild or re-place them all. Rejected.

### 5. Portrait arrangement, and landscape touch placement

Starting positions, all in `src/config/layout.js` and checked by `tests/layout.test.js` at heights 640 and 780:

- **Portrait (360 × H).**
  - The top bar is 104 px tall (`ui_top_bar`, 360×104). Row 1: DAY or RANGE, SCORE, QUIVER with icon. Row 2: the horseshoe icons, pace with icon, CROWD ×n. Row 3: the crowd meter, the draw label and the draw meter at scale 1. Row 4: ROYAL VOLLEY on the left and TIME on the right (both can show in a range, so they need their own places). The pause button sits in the top bar's right corner (`ui_touch_pause`, 32×32).
  - The playfield is at x 4 and y 104. The 4 px margins either side show the panel color.
  - The controls strip is 160 px tall (`ui_touch_bar`, 360×160) at the bottom. The steer zone is its left half (`ui_touch_pad`, 96×96, with `ui_touch_knob`, 32×32). Jump, L and R (64×64 each) sit on the right: L and R side by side at the bottom, jump above and between them.
  - Menus stack in one column: title (with `ui_logo_small`, 240×80, and `ui_title_bg_portrait`, 360×780, both already asked for by SS-28), start, best, hint; intro day, subtitle and a wrapped hint; pause buttons; the Bonus Range card; the Tally in `ui_tally_panel_portrait` (344×300); the end screen's day rows above its summary lines in `ui_gameover_panel_portrait` (344×560), with PLAY AGAIN above TITLE.
- **Landscape on a touch device.** The steer zone is the left panel below the HUD rows (y ≥ 260), with the pad resting at its center when not in use. In the right panel, below the draw meter: jump at (808, 370), L at (744, 460), R at (872, 460). The pause button is at the right panel's top-right corner. A layout test checks that no touch zone overlaps a HUD row or the playfield.

Text that is wider than 352 px in landscape (the intro hints, the dev hint) gets a `wrap` width in portrait, applied by `placeText`.

### 6. Phone-ready page

`index.html`:
- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
- `#game` is `position: fixed` with its edges at `env(safe-area-inset-*)`, so its box is the safe area. (The first idea was padding plus `100dvh`, but Phaser's FIT measures the parent's bounding box without taking padding off.)
- `touch-action: none` on `html`, `body` and `#game`, `overscroll-behavior: none`, `user-select: none` and `-webkit-touch-callout: none`. A `contextmenu` handler on the canvas stops the long-press menu.
- The iOS Safari `gesturestart` event is cancelled, because it ignores `user-scalable=no`.

The `screenWatcher` measures `#game`'s bounding box, so the insets are already taken off.

### 7. Rotation pauses a running ride

The `layout` event handler in `RideScene` calls `openPause()` when the orientation changes, not when only the portrait height changes. `openPause` already ignores a ride that isn't running or is already paused, so the range intro card and menus are unaffected. Fingers leave the screen while a phone turns, so letting the course run blind would cost horseshoes. The pause menu re-places itself to the new layout like every other scene.

### 8. Mobile Playwright project

`playwright.config.js` gets `mobile-portrait` and `mobile-landscape` projects on the dev server with `hasTouch: true`, `isMobile: true` and a phone user agent, running `touch.spec.js` and `layout.spec.js` at 390×844 (portrait) and 844×390 (landscape). The tests rotate with `page.setViewportSize`. Touches are sent through CDP `Input.dispatchTouchEvent` from new `e2e/support.js` helpers (`touchDown`, `touchMove`, `touchUp`, `tap`, `tapButton`) that turns game coordinates into page coordinates the same way `clickButton` does. That supports several touch points at once, which Playwright's `page.touchscreen.tap` can't. Lifting one finger while others stay down is a `touchEnd` that lists only that finger. A `touchMove` that leaves it out doesn't lift it. The desktop projects keep their 960×540 viewport. `display.spec.js` adds tall window sizes and expects the portrait game size for them.

## Risks / Trade-offs

- [Phaser input on a camera with a viewport offset] → UIScene (full-screen camera) handles all touch input, and the ride scene takes no pointer input. So the playfield camera's offset never affects hit testing.
- [`setGameSize` while a scene is mid-frame] → It is called from the watcher's debounced animation-frame callback, outside scene updates. A unit test covers `setScreen` and the layout event. The e2e rotation test checks that the course tick keeps rising and the score is kept.
- [Browser bars showing or hiding change the portrait height often while scrolling] → The page can't scroll (decision 6), and a height-only change re-places but doesn't pause.
- [Portrait playfield is shorter (384–524 px vs 540), so less of the course ahead shows] → That's accepted for a phone. The rider's heights are tuned for portrait separately. Balance is SS-18's job and can revisit this.
- [Small screens make 64 px buttons small in CSS pixels] → At 390 CSS px wide, the game scales by about 1.08, so the buttons are about 70 CSS px, above the common 44–48 px touch target. Landscape phones scale down (390/540 ≈ 0.72), so buttons are about 46 CSS px. That's acceptable, and the manual check covers it.
- [Mixing keyboard and touch in one input could change keyboard behavior] → The key table only gains new codes. Existing keyboard tests and fingerprints must stay green, and a new test mixes the two.
- [New asset rows for david] → Called out in ASSETS.md and the CHANGELOG. Nothing delivered is invalidated.

## Migration Plan

Nothing to migrate. Static build, no stored-data change. Roll back by reverting the merge and the 0.1.7 tag.
