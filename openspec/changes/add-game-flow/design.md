# Design

## Context

See proposal.md (Why) for the gaps. The current state that shapes the approach:

- **Scenes already chain.** `src/util/runFlow.js` holds the pure flow helpers (`tournamentFrom`, `afterCourse`, `afterRange`, `tallyLines`). Scenes pass the tournament along in scene data. `RideScene` is the shared base of `CourseScene` and `BonusRangeScene`. It owns `openPause` / `closePause`, which stop the ride and the `UI` overlay and launch `Pause` with `{ride}`. `running` is false while the range's intro card holds the ride, and `openPause` already ignores Esc then.
- **Focus handling.** `bindKeyboard` releases every key on Phaser's game `BLUR` and `HIDDEN` events. The e2e support filters out the browser's own trusted blurs (`browser-testing` › Focus-safe tests), so only a blur the test sends with `blurWindow` reaches the game.
- **HUD.** `UIScene` is text plus the horseshoe icons, the crowd meter and the side panels, with positions from `layout.landscape.ui`. The draw meter exists only in `AimView` (world space, above the rider), computed from `aimOf(state)` and `bow.draw / RULES.bow.fullDrawTicks`. The manifest already declares `ui_icon_arrow` (16×16) and `ui_icon_pace` (16×16, 3 frames), and nothing uses them yet.
- **Popups.** `PopupsView.onEvent` builds `+points` (and `DEAD CENTER`) from `targetHit`. That event already carries `ring`, `crowd` (the multiplier at release), `base` and `points`, so the engine doesn't need to change.
- **End screen.** `GameOverScene` shows the heading, score and best line inside a 400×300 placeholder panel. The run totals logic lives in `src/core/stats.js` (`addRunTotals`, `accuracy`) and is used by `runRecord`. A recordable run has stats on every day and range. A ride ended by a dev key or edited by a test helper has none (`rideHandover`).
- **Layout.** Only landscape has positions (portrait arrives in SS-16). `tests/layout.test.js` already checks that the Tally's lines fit inside its panel.

## Goals / Non-Goals

**Goals:**
- All new display text is computed by pure, unit-tested helpers: the intro hint lookup, popup labels, the HUD draw readout and the end-screen breakdown. Scenes only place text.
- The HUD's draw meter and `AimView`'s meter always agree, because both use one helper.
- Abandoning a run (RESTART or QUIT) keeps going through the same path as today's QUIT, so SS-14's "records nothing" rule holds without new recording code.
- Focus-loss pausing works in real browsers and stays testable with the existing `blurWindow` helper, without making headless runs flaky.

**Non-Goals:**
- No engine, tournament or record format changes, and no `RULES_VERSION` bump.
- No change to how the course intro auto-advances (2 s or Enter / Space / click).
- No portrait layout entries.

## Decisions

### 1. RESTART starts a new tournament, not the current day

`PauseScene.restart()` stops `UI` and the ride, then starts `CourseIntro` with `createTournament(runSeed())`, which is the same call PLAY AGAIN makes. Nothing is recorded, because recording happens only in `GameOverScene`, which is never reached.

*Alternative: restart the current day* from the tournament as it stood when the day began. The tournament object is only updated in `endDay`, so the code would be trivial, and the replay would even verify. But it is a free continue (the project allows none) and lets a player reroll a hard day until it goes well, which undermines score chasing and the future leaderboard. Rejected.

### 2. Focus loss opens Pause through the ride, with a small presence tracker

- **In a ride.** `RideScene.create` subscribes to `game.events` `BLUR` and `HIDDEN` with a handler that calls `this.openPause()`, and unsubscribes on `SHUTDOWN`, following the same pattern as `bindKeyboard`. `openPause` already returns early when `pauseOpen` or `!running`, which covers the range's intro card, a second blur while paused, and `BLUR` and `HIDDEN` arriving together. While a ride is stopped by `scene.pause()`, its handler still runs but finds `pauseOpen` true and does nothing.
- **Between rides.** A new `src/input/presence.js` tracks whether the window has focus and the page is visible. It is set up once in `BootScene` on `game.events` (`BLUR` / `HIDDEN` → away; `FOCUS` / `VISIBLE` → present) and starts as *present*. At the end of `RideScene.create`, if `running` and the tracker says away, the ride calls `openPause()` before any `update` runs, so no tick is played. This covers the course intro auto-advancing into a course while the player is in another tab.
- We use our own tracker instead of Phaser's `game.hasFocus`: that flag's initial value depends on focus events a headless test page may never get. Our tracker starts present and changes only on events the game actually sees, so the focus-safe filter in the e2e support keeps it stable in tests.
- **A held draw.** `openPause` already calls `keyboard.releaseAll()` first, so pausing on blur behaves exactly like pausing with Esc today (`controls` › No stuck keys). The existing course-view focus-loss test is changed to resume (RESUME) before it checks that the draw was let go.

### 3. One draw readout for the HUD and the aim view

A new pure helper, `drawReadout(state)` in `src/view/labels.js` (no Phaser; it isn't in `src/core/` because its 0 to 1 share isn't integer math), returns `{side: 'L' | 'R' | null, share}`, where `share` is the draw strength from 0 to 1, full at `RULES.bow.fullDrawTicks`. It returns `null` side and share 0 whenever `aimOf(state)` is null (no draw, or crashing). `AimView` switches to it for its fill. `UIScene` reads the ride's engine as it already does and shows `DRAW L` / `DRAW R` / `DRAW` and the bar. The bar reuses `ui_draw_frame` / `ui_draw_fill`, drawn at a `scale` from layout (2 in landscape), with nearest-neighbor scaling, so no new asset is needed.

The quiver and pace rows each get their icon to the left of the text (`ui_icon_arrow`; `ui_icon_pace` frame `RULES.paces.indexOf(pace)`). Landscape `ui` rows are re-spaced so each value has its own row. Left panel: day, score, horseshoes, timer. Right panel: quiver, pace, crowd text, crowd meter, volley, draw label, draw meter. A layout test checks every row stays inside its side panel.

*Alternative: move the meter above the rider into the HUD only.* The meter by the rider is where the player is looking, and `course-view` requires it. Rejected: we keep both.

### 4. Popup labels as a pure helper

`popupLines(event)` in the same `src/view/labels.js` returns the lines for a `targetHit`: `+points`, then `RING r` with ` ×c` when `crowd > 1`, then `DEAD CENTER` when it applies. `PopupsView` joins them with `\n`, keeps its colors, and keeps `last` for tests. The pace multiplier isn't shown: it is fractional and the event doesn't carry the pace, and the `+points` line already includes it. "Multiplier" in the game's terms means the crowd's x1 to x5, which matches the ticket.

### 5. End-screen breakdown

`endBreakdown(tournament, labels)` in `src/util/runFlow.js` returns `{header, days, summary}`:
- `days`: one row per `tournament.days` entry: day number, course score, range points or `-`, padded into columns (the font is monospace).
- `summary`: `CLEAN COURSES n` (days with `clean`), `RANGES FINISHED n` (ranges with `finished`), then, only if every day has `stats` and every ridden range has `stats`, the totals from `addRunTotals` and `accuracy`, the same functions `runRecord` uses, so the end screen and the record can't disagree.

`GameOverScene` lays the day rows out in a left column and the summary in a right column inside a 600×420 panel, with PLAY AGAIN and TITLE side by side below. The panel size changes in the manifest and ASSETS.md (SS-28 row). The heading, score and best line move up. The layout test checks that eight rows (header plus seven days) and seven summary lines fit inside the panel above the buttons.

*Alternative: a scrolling or paged per-day Tally replay.* More code, and more screens to click through before PLAY AGAIN. Rejected for the demo.

### 6. Intro hints in config

`FLOW.introHints` is an array of 7 strings, index 0 for Day 1. `CourseIntroScene` shows `introHints[day - 1]` at `layout.courseIntro.hint`. A unit test checks that there is one hint per day (`COURSE.days`), that the hints are distinct, and that each fits the screen width at the hint's font size. Starting text, to check against `src/courses/days.js` during apply:

1. Hold J or K to draw, release to fire. Lead your target.
2. Pennants score double. Inner rings build the crowd.
3. Swinging targets sway. Heralds and banners cost points.
4. Targets ride on carts. Rival riders share the trail.
5. Riders carry targets up the trail. Aim where they will be.
6. Gallop doubles your points, if you can keep up.
7. Final day. Finish the course and its range to win.

## Risks / Trade-offs

- [A real browser fires `BLUR` on harmless things (DevTools focus, a permission prompt), which pauses the game] → That's the intended behavior and matches common browser-game practice. Resume is one key.
- [Tracker out of step with reality (we missed a `FOCUS` event), so a ride opens paused while the player is present] → It costs one press of Esc or RESUME. Every key press on the canvas also means the window has focus, and Phaser fires `FOCUS` then.
- [Headless e2e page gets an unexpected trusted blur and pauses a test mid-ride] → The existing focus-safe filter already stops those from reaching the game, and `focus.spec.js` guards it.
- [A test's `blurWindow` leaves the tracker *away*, so the next ride in that test opens paused] → A new `focusWindow(page)` helper in `e2e/support.js` sends the matching `focus` event. Tests that blur restore focus before moving on, unless they are checking the paused-on-start case.
- [Larger end panel crowds the 540 px screen] → 600×420 leaves 60 px top and bottom, and the layout test enforces the fit. Portrait (SS-16) will need its own arrangement, which is out of scope here.
- [Asset size change for david] → Called out in ASSETS.md and the CHANGELOG. The panel isn't drawn yet (placeholder), so nothing is lost.
- [Popup text gets taller (three lines) and overlaps nearby popups] → Popups already fade in a short time. The detail line is drawn smaller if it turns out cluttered in the manual check (font size in `VIEW.popup`).

## Migration Plan

Nothing to migrate. Static build, no stored-data change. Roll back by reverting the merge and the 0.1.6 tag.
