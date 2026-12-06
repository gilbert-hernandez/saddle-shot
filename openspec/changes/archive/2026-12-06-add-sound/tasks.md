# Tasks

## 1. Sound files, list and loading

- [x] 1.1 Check the Phaser 4.2.1 sound API in `node_modules/phaser` (design: risks): `load.audio`, `sound.play`/`sound.add`, `stopAll`, `locked`, and how it unlocks and whether it queues sounds while locked. Write the findings into design.md decision 6 if they differ from it. Verify by the design note.
- [x] 1.2 Copy the 28 WAVs from `assets-src/sfx/export/wav/` to `src/assets/sfx/`. Add `assets-src/sfx/export/` to `.gitignore`, keeping `assets-src/sfx/saddle-shot.sfx.json` tracked. Add `src/config/sound.js` (design decision 3) with all 28 sounds, the ring bands, the stride lengths, the storage key and the M key code, exported through `src/config/index.js`. Add `src/audio/available.js` (a glob of `./sfx/*.wav`). Unit test (`tests/soundList.test.js`): every declared file exists, every WAV is declared, keys are unique, volumes are within 0..1. Verify with `npm test`.
- [x] 1.3 `PreloadScene` loads every available sound by key (design decision 8). Verify with `npm run check`, and with `npm run dev` showing no load errors in the console.

## 2. Pure mapping, hoofbeats and mute storage

- [x] 2.1 `src/audio/sfxFor.js` `soundsForTick(events)` (design decision 4). Unit tests (`tests/sfxFor.test.js`), one per spec scenario: ring bands 3/6/9; dead center → inner thunk + bell, no miss thud; a miss → miss thud; a penalty hit → sting, no miss thud; a volley's three fires and three outer hits on one tick → one twang, one thunk; a crash while drawing → stopDraw + crash; a crowd rise within a level → no cheer; a level-up → cheer; a drop → groan; `targetMissed`/`respawned` → nothing. Verify with `npm test`.
- [x] 2.2 `src/audio/hoofbeats.js` `nextHoof(counter, state)` (design decision 5). Unit tests: a hoof every stride at each pace; Gallop more often than Trot over 300 ticks; none while airborne, crashed or respawning, or after the ride ends; the counter restarts after landing. Verify with `npm test`.
- [x] 2.3 `src/audio/muteStore.js` `load(storage)` / `save(storage, muted)` with an injectable storage, as in `src/score/scores.js`. Unit tests: nothing saved → not muted; save then load round-trips; a storage that throws on every call → not muted, and save doesn't throw. Verify with `npm test`.

## 3. Player and ride sounds

- [x] 3.1 `src/audio/player.js` (design decision 6): set up in `BootScene` with the game-wide sound manager. Includes `play`/`playAll`, per-sound `gapMs`, the first-input unlock (capture-phase `keydown`/`pointerdown` on `window`, guarded against double install), mute with `stopAll` and the `'sound-changed'` event, the global M key (repeats ignored), the `bowDraw` handle with `stopDraw()`, and the dev-only `window.__SOUNDS__` log. Unit-test the gating with a fake sound manager: dropped before the unlock, dropped while muted, dropped while locked, gap respected, logged only when started. Verify with `npm test`.
- [x] 3.2 `RideScene` plays each tick's sounds and the hoofbeat after `step`, before the view pieces (design decision 7). It also calls `stopDraw()` in `openPause` and when the ride settles or shuts down. Browser test (new `e2e/sound.spec.js`): make a first input, ride a scripted course start (fire and hit a placed target, fire and miss, jump, spur and rein, as `e2e/juice.spec.js` places targets), then read `__SOUNDS__` and find the twang, a thunk, the miss thud, the jump, the landing, the pace-up and pace-down sounds and hoofbeats. Check that no hoofbeat is logged between the jump and the landing, and that none is logged while paused. Also check that a ride replayed from its recorded inputs ends in the same state as with sound muted. Verify with `npx playwright test e2e/sound.spec.js --workers=2`.

## 4. Menus and the mute toggle

- [x] 4.1 `Button` sounds: `uiMove` on a mouse `pointerover` (not touch), and `uiSelect` on activation, with an optional `'back'` sound used by QUIT and TITLE. Enter/Space handlers on Title, CourseIntro, the BonusRange intro, Tally and GameOver play `uiSelect`; `openPause` plays `uiBack`. Browser test in `e2e/sound.spec.js`: Enter on the title logs `uiSelect`; Esc then QUIT logs `uiBack` twice. Verify with `npx playwright test e2e/sound.spec.js --workers=2`.
- [x] 4.2 SOUND button on Title and Pause (design decision 7), with `title.sound` and `pause.sound` positions in `src/config/layout.js` for landscape and portrait. It relabels on `'sound-changed'` and plays `uiSelect` after unmuting. Extend `tests/layout.test.js`: the button is on screen and overlaps no other button or text in both orientations. Update the controls hint in `src/config/flow.js` with "M sound". Verify with `npm run check`.
- [x] 4.3 Browser tests in `e2e/sound.spec.js` for mute and the unlock: SOUND on the pause menu reads OFF, the menu stays open, RESUME continues from the same tick, and nothing is logged while muted; M mid-course mutes and unmutes without pausing; muting then reloading keeps SOUND: OFF; with every `localStorage` call throwing (an init script), M still mutes with no page error; an idle title logs nothing for 2 s, and the first Enter logs only `uiSelect`. Add one mobile-project case: tap SOUND on the pause menu. Verify with `npx playwright test e2e/sound.spec.js --workers=2`.
- [x] 4.4 README: a Sound section (what plays, the M key and SOUND button, how to edit and re-export the sounds from `assets-src/sfx/saddle-shot.sfx.json` with the arcade-sfx MCP into `src/assets/sfx/`). Verify with `npm run format:check`.

## 5. Final checks and release

- [x] 5.1 Full browser suite three times in a row with `npx playwright test --reporter=line --workers=2`, with no commits during the runs. Verify with three clean runs. Done 2026-12-05. The first set of three had one failure in run 3: the scripted Day 1 playthrough scored 0 in its Bonus Range. It failed the same way on master (1 in 6), so it was already flaky: `shootAt` checked the aim once per polled frame and let go a few ticks late, so slow frames drew past the target. `shootAt` now lets go of the draw key on the exact engine tick, inside the ride's per-tick input read. The playthrough then passed 8/8 and the full flow 3/3, and the second set of three full runs was clean (112 passed, 1 portrait-only skip each).
- [x] 5.2 Manual check: run `npm run dev` and check in the browser with speakers on.
  - The title is silent until the first key or click.
  - Hoofbeats quicken from Trot to Gallop and stop in the air and after a crash.
  - The bow creaks while drawing and twangs on release.
  - Thunks get brighter toward the center, and a bullseye rings.
  - The crowd cheers on a level-up and groans on a miss or crash.
  - The fanfare plays when a volley is ready; a dry click plays with an empty quiver; course clear, time up and game over play.
  - Nothing is too loud or stacks into noise at a Gallop.
  - M and the SOUND button mute instantly and stay muted after a reload.

  Tune `SOUND` volumes, gaps and stride lengths by ear. Then check a phone in portrait and landscape: sound starts after the first tap, and the SOUND button is reachable. Verify by the user confirming.
- [x] 5.3 Update the SS-19 ticket to what shipped (sound effects only, the mute button and M key) and name the change. Bump package.json to 0.2.2 and add the dated CHANGELOG.md section naming SS-19. `rulesVersion` is unchanged. Verify with `npm run check` (including the changelog test) and `openspec validate add-sound --strict`.
