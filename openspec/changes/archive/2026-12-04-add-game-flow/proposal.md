# Proposal

## Why

Vikunja: **SS-15** (HUD and game flow). Target version: **0.1.6** (patch bump). SS-9 through SS-14 built the whole scene loop one piece at a time: Title → course intro → course → Bonus Range → Tally → next day or end screen → play again. Each piece was kept minimal, with notes saying "the rest arrives in SS-15". What's still missing from the ticket's acceptance criteria:

- The course intro shows only `DAY n of 7`, with no hint about the rules or what's new that day.
- The HUD has no draw meter. The only one floats above the rider.
- The pause menu has RESUME and QUIT but no RESTART. Losing window focus releases keys but doesn't pause, so a course keeps running while the player is away.
- Score popups show only the points, so the player can't see the ring or the crowd multiplier behind them.
- The end screen shows the run score and best line but no breakdown of the run.
- No single browser test walks the whole flow and checks each of these pieces on the way.

This change fills those gaps so the demo plays as a finished loop.

## What Changes

- **Course intro rules hint.** Under `DAY n` / `of 7`, the intro shows one hint line for that day, taken from a per-day table in config. Day 1 explains drawing and firing. Later days name what the day introduces (pennants, swinging targets, carts and rivals, carried targets) or give a scoring tip (inner rings build the crowd, a clean course earns a horseshoe).
- **HUD draw meter.** The right panel gains a draw meter: `DRAW` with the side being drawn (`DRAW L` / `DRAW R`), and a bar that fills with draw strength and is full at full draw. It is empty with plain `DRAW` when no draw is in progress. The meter above the rider stays. The quiver count and pace use their manifest icons (`ui_icon_arrow`, `ui_icon_pace`) beside the text. Panel positions are reworked in the layout config so every HUD value has its own row.
- **Pause menu: RESUME, RESTART, QUIT.** RESTART abandons the run and starts a new tournament at the Day 1 course intro with a new run seed. Like QUIT, it records no score and no run record. Restarting only the current day isn't offered, because that would be a free continue and would let a player reroll a day.
- **Pause on focus loss.** When the window loses focus or the page is hidden during a running course or Bonus Range, Pause opens, just as if Esc had been pressed. Nothing happens on the Bonus Range's intro card, on menus, or when Pause is already open.
- **Score popups with ring and multiplier.** Each target hit floats `+<points>` with a second line `RING <ring>`, followed by ` ×<crowd>` when the arrow was fired at a crowd multiplier above 1. `DEAD CENTER` still goes under it when it applies. Penalty and Royal Volley popups are unchanged.
- **End screen breakdown.** Under the heading, score and best line, the end screen shows one row per day ridden (course score and Bonus Range points, `-` for a range not ridden) and a run summary: `CLEAN COURSES n`, `RANGES FINISHED n`, and, when every ride kept its stats, the run's `ACCURACY`, `BULLSEYES`, `DEAD CENTERS`, `CROWD PEAK` and `PACE BONUS`. The same screen serves GAME OVER and TOURNAMENT WON. The end-screen panel grows to fit (`ui_gameover_panel` goes from 400×300 to 600×420 in ASSETS.md and the manifest). PLAY AGAIN and TITLE sit side by side under it.
- **Full-flow browser test.** A new e2e test walks Title → intro (hint shown) → course (HUD draw meter, a hit popup with ring and multiplier) → pause, blur pause and RESTART → Bonus Range → Tally → later days → TOURNAMENT WON with the breakdown, then PLAY AGAIN. GAME OVER with its breakdown is covered as well. Existing flow tests are updated where the pause menu and focus loss change.

## Non-goals

- Final HUD, panel, button and popup art. Those are david's SS-26 to SS-28 tickets. This change uses the manifest keys and placeholders, and updates ASSETS.md only where a size changes.
- Portrait positions and touch controls (SS-16). Layout entries are added for landscape only, as the layout config already does.
- Sound and music, including pause and popup sounds.
- A confirmation dialog for RESTART or QUIT.
- Restarting the current day, continues, or saving a run to resume later.
- Changing scoring, the engine, run records or `RULES_VERSION` (stays 6). Popups and the breakdown only display what the engine and tournament already hold.
- The sitewide leaderboard, and any change to how bests are recorded (SS-14 owns that).
- Pausing the course intro's auto-advance on focus loss. The course pauses as soon as it starts if focus is lost while it runs (see design).

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `game-flow`: the course intro shows a per-day rules hint; a new **Pause menu** requirement (RESUME, RESTART, QUIT, Esc, opening on focus loss or a hidden page, and abandoning a run records nothing); the end screen shows the per-day breakdown and run summary.
- `hud`: the HUD shows a draw meter (side and strength); quiver and pace carry their icons.
- `course-view`: target hit popups show the ring and the crowd multiplier under the points.
- `browser-testing`: scene flow coverage adds the full-flow walk (intro hint, HUD draw meter, popup detail, pause RESTART, pause on blur, end-screen breakdown for both results).

## Impact

- Scenes: `CourseIntroScene` (hint line), `PauseScene` (RESTART button, new tournament), `RideScene` (opens Pause on game `BLUR` / `HIDDEN` while running, listeners removed on shutdown), `UIScene` (draw meter, icons, new rows), `GameOverScene` (breakdown rows and summary, buttons side by side).
- View: `PopupsView` (ring / multiplier line for `targetHit`).
- Pure helpers in `src/util/runFlow.js`: `endBreakdown(tournament, labels)` (day rows and summary lines; stats only when every ride has them), `popupLabel(event)` (or in a small view helper), `drawSide(state)`. All are unit-tested.
- Config: `src/config/flow.js` (`introHints` for days 1 to 7, pause RESTART label, end-screen labels), `src/config/layout.js` (landscape `courseIntro.hint`, `pause.restart`, reworked `ui` rows with `drawMeter`, larger `gameOver` panel with `days` / `summary` columns), `src/assets/manifest.js` and ASSETS.md (`ss_ui_gameover_panel.png` 600×420).
- Tests: `tests/runFlow.test.js` (breakdown, hints, popup label), `tests/layout.test.js` (breakdown fits the panel, HUD rows inside the side panels), `tests/manifest.test.js` if it pins the panel size; e2e `flow.spec.js` (pause RESTART, blur pause), `course-view.spec.js` (the focus-loss test now also expects Pause), `targets.spec.js` (popup detail), new `e2e/fullflow.spec.js`.
- Docs: README controls / flow notes (pause on focus loss, RESTART), `package.json` 0.1.6, CHANGELOG. No new dependencies.
