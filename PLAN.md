# Saddle Shot: plan (approved 2026-11-27)

## Context

Gilbert wants a third browser game alongside Gun Hands (GH) and Splat Attack (SA). The genre reference is the NES-era "forced-forward delivery" game, rebuilt as an original: a **mounted archer** gallops down a tournament course, dodging obstacles and shooting arrows at targets, scoring by **how close each arrow lands to the bullseye**. This step creates the Vikunja project and tickets; code starts later, one OpenSpec change per Dev ticket, as in SA.

Decisions so far: name **Saddle Shot** (prefix `SS`, saddleshot.hernandez.solutions) · **top-down, scrolls up** · **draw & release** aiming · **medieval tournament** theme · **courses + lives** run shape.

Vikunja: new project **Saddle Shot** (`SS`) · Repo: `~/MyGames/SaddleShot` · Branch `master` · Code: Gilbert · Art: david · Stack: Phaser 4 + Vite, same versions and tooling as `~/SplatAttack`.

## 1. The game

**Genre mechanics** (as in forced-forward delivery games): the world scrolls on its own; you steer across the road and change speed but never stop; you fire to either side at passing targets; obstacles cost lives; a bonus run ends each stage.

**What makes it ours.** The NES game is the genre reference only. Its name, characters, art, diagonal layout, houses and newspapers, stages, music, sounds and score tables are not used.

- **Theme:** a medieval archery tournament. You ride the lists, castle grounds and village lanes before the crowd. Original cast, drawn by david.
- **Draw & release (core skill):** hold Left Draw or Right Draw to pull the bow; let go to fire. Draw time sets how far the arrow flies from the trail. The arrow keeps the horse's forward speed, so you **lead the target**: fire early at a gallop, late at a trot. Holding too long makes your arm shake, adding wobble. All values in `src/config/`.
- **Distance scoring:** each hit scores by its distance from the center: 10 rings (10…1 pts), plus a **dead-center** bonus. A missed target scores nothing and breaks the crowd streak.
- **The Crowd (signature mechanic):** consecutive inner-ring hits (8+) build the crowd meter, a ×1→×5 score multiplier. Misses, crashes or hitting a **spectator, herald or royal banner** (penalty objects placed near targets) drop it. A full meter calls a **Royal Volley**: your next draw fires three arrows.
- **Pace:** Trot / Canter / Gallop (spur and rein). Faster pace multiplies points but leaves less time to react and lead targets.
- **Obstacles:** hay bales and low fences (**Jump** over them), carts, barrels, squires carrying lances, loose chickens and pigs, mud (slows you), rival riders who cut across the course. A crash costs a horseshoe (life); you restart a short distance back.
- **Quiver:** 12 arrows. Arrow bundles lie on the trail; with no arrows left you can't score, only dodge.

### Run shape: the Tournament

- **7 courses** (Day 1–7). Each is longer and denser, with more moving targets, faster rival riders and more penalty objects.
- Courses are stitched from hand-made **segments** chosen by a seeded RNG from each day's pool, so every run differs while the difficulty stays controlled.
- **3 horseshoes** per run, +1 for a clean course (no crashes). Losing the last one ends the run.
- **Bonus Range** after each course: a short timed gauntlet with lots of targets and jumps. A crash ends the range with no life lost.
- **Course tally:** accuracy %, bullseyes, crowd peak, pace bonus, clean-course bonus.
- Finish Day 7 to win; the run's score stands. No continues.

### Target types

Standard butts (various distances from the trail) · small pennant targets (worth more) · swinging targets on posts · targets on moving carts · targets carried by rival riders (late courses). Hit marks stay on the target so the player sees where each arrow landed.

### Leaderboard-ready (no leaderboard in the demo), as in SA

- Pure, deterministic engine: seeded RNG, fixed 60 Hz ticks, integer math. Same seed + inputs = same run.
- Each finished run produces a **run record** (version, `rulesVersion`, seed, inputs, score, stats) that Node can replay to recompute the score.
- Personal bests are stored in the browser only. No accounts or network calls.

### Controls

Keyboard: A/D or ←/→ steer · W/↑ spur · S/↓ rein · J (hold) draw left · K (hold) draw right · Space jump · Esc pause

Touch: left thumb drag to steer and pace · right side has hold-to-draw **L** and **R** buttons · jump button · pause button. Plays in portrait and landscape.

### Demo definition of done

- Title → course intro → course → bonus range → tally → next day or game over → play again
- 7 courses, 5+ obstacle types, 5 target types, crowd meter, Royal Volley, pace, jump, quiver, lives, bonus range
- A course takes about 60–120 s
- Every run ends with score, breakdown and personal best, and makes a verifiable run record
- david's art fully swapped in
- Playable on phones by touch alone, in portrait and landscape
- Live at saddleshot.hernandez.solutions and listed in Arcade

Not in the demo: leaderboard, accounts, multiplayer, horse upgrades or shop. Sound is optional.

## 2. Architecture (mirrors `~/SplatAttack`)

- `src/core/`: pure engine with no Phaser: `rng`, `world` (scroll, positions), `rider` (steer, pace, jump), `bow` (draw, release, flight, drift, wobble), `targets` (ring scoring), `obstacles` (collision), `course` (segment stitching), `crowd`, `tournament`, `replay`.
- `src/courses/`: segment definitions (data), plus a day table listing the pools and density.
- `src/scenes/`: Boot → Preload → Title → CourseIntro → Course (+ UI) → BonusRange → Tally → Pause → GameOver.
- Screen: playfield 352 px wide (11 × 32 px tiles: 3-tile trail, verges with targets on both sides). Landscape 960×540 puts the HUD in side panels; portrait is 360 wide and 640–780 tall. Positions come from a layout config.
- Touch produces the same per-tick input masks as the keyboard, so rules and replays are unaffected.
- `src/config/`: every tunable. `src/assets/manifest.js` lists every graphic, with generated placeholders at the right size. `ASSETS.md` stays in sync with it.

Carried over from SA: Vitest + coverage, Prettier, ESLint, JSDoc type-check, `npm run check`, Playwright with a video per test, `npm run record`, manifest ↔ ASSETS.md sync test, GitHub Actions CI, release check and archive, `window.__GAME__` in dev builds only, version on the title screen, CHANGELOG test. New: `npm run sim`, a headless bot that rides every day's course to check that each one can be finished and to report the score spread.

## 3. Vikunja setup

1. Create project **Saddle Shot**, identifier `SS`, top level like GH and SA. Its description has a game summary, demo definition of done, controls, art conventions (32 px pixel art, transparent PNG, single-row strips, `ss_<category>_<name>_<anim>.png`, original designs only, with the NES game named as off-limits as reference art) and workflow, all modeled on the SA project description.
2. Kanban buckets: To Do → In Progress → Review → Done (done bucket).
3. Labels: reuse **Dev**, **Art**, **M1 Core**, **M3 Art & Polish**; create **M2 Tournament**.
4. Create the tickets below. Each Dev ticket gets acceptance criteria, a target **Version**, **After:** dependencies and an `OpenSpec change:` name, as in SA. Each Art ticket gets deliverables, format and a link back to the project's art conventions. Labels are attached with `task_labels_create`.
5. Save this plan as `~/MyGames/SaddleShot/PLAN.md` (the scaffold comes later, in SS-1).

### Tickets

**M1 Core (Dev)**
- SS-1 Project setup: Vite + Phaser scaffold, scenes, asset manifest, versioning (0.0.1, `setup-phaser-project`)
- SS-2 Dev tooling: lint, types, coverage, Playwright, CI, release check (0.0.2, `add-dev-tooling`)
- SS-3 Core engine: fixed tick, seeded RNG, scrolling world, rider steer/pace/jump (0.0.3, `add-core-engine`)
- SS-4 Course builder: segments, seeded stitching, day table (0.0.4, `add-course-builder`)
- SS-5 Obstacles & crashes: collision, jump-over, mud, horseshoes, respawn (0.0.5, `add-obstacles`)
- SS-6 Bow: draw & release, flight with forward drift, wobble, quiver & pickups (0.0.6, `add-bow`)
- SS-7 Targets & distance scoring: rings, dead-center, hit marks (0.0.7, `add-target-scoring`)
- SS-8 Course rendering, camera & keyboard input (0.0.8, `add-course-view`)
- SS-9 First playable: one course from start to finish (0.1.0, `first-playable`)

**M2 Tournament (Dev)**
- SS-10 The Crowd: streak meter, multiplier, penalty objects, Royal Volley (signature) (`add-crowd-meter`)
- SS-11 Special targets: pennants, swinging, cart-mounted, rider-carried (`add-special-targets`)
- SS-12 Tournament: 7 days, difficulty ramp, lives, clean-course bonus (`add-tournament`)
- SS-13 Bonus Range (`add-bonus-range`)
- SS-14 Scoring breakdown, run records, replay verification, personal bests, `npm run sim` (`add-run-records`)
- SS-15 HUD & game flow: title, intro, pause, tally, game over, play again (`add-game-flow`)
- SS-16 Touch controls + portrait/landscape layouts (`add-touch-controls`)

**M3 Art & Polish (Dev)**
- SS-17 Integrate david's art (replace placeholders)
- SS-18 Juice & balance pass
- SS-19 Sound & music (optional; can use the arcade-sfx MCP)
- SS-20 Deploy demo to saddleshot.hernandez.solutions + list in Arcade (0.3.0; needs SSH credentials from Gilbert at deploy time)

**M3 Art & Polish (Art, david)**
- SS-21 Art: Style guide, palette & archer/horse concept (start here), with a 960×540 and a 360×780 mock-up
- SS-22 Art: Archer on horse: trot/canter/gallop, jump, draw & shoot L/R, crash
- SS-23 Art: Targets: ring butts, pennants, swinging/cart targets, hit marks
- SS-24 Art: Obstacles & characters: hay, fences, mud, carts, barrels, animals, squires, rival riders, spectators, heralds, banners
- SS-25 Art: Tournament grounds tileset (32×32, vertical scroll): trail, grass, lists, village, castle edges
- SS-26 Art: Arrows, quiver pickups & FX: flight, hit puff, ring popups, dust, Royal Volley
- SS-27 Art: UI kit: draw meter, quiver, horseshoes, crowd meter, touch buttons, icons
- SS-28 Art: Title logo, title screen, course tally & game-over panel

## 4. Verification

- `projects_list` shows **Saddle Shot** (`SS`) with Kanban buckets To Do / In Progress / Review / Done.
- `tasks_list` with `project_id = <SS id>` returns 28 tasks (SS-1…SS-28). Each has its Dev or Art label and one milestone label; Dev tickets have a version and an OpenSpec change name.
- Spot-read SS-1, SS-10 and SS-21 to check their formatting against SA-1, SA-7 and SA-18.
- `~/MyGames/SaddleShot/PLAN.md` exists and matches this plan.
