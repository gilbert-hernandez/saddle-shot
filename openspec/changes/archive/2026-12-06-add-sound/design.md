# Design

## Context

- The engine (`src/core/`) is pure and already reports everything a sound needs as events. `RideScene.update` steps it at 60 Hz and hands each tick's events to the view pieces (`piece.onEvent`) and to the HUD (`RIDE_EVENT`). Course and Bonus Range both extend `RideScene`, so one hook covers both.
- Each landed arrow emits `arrowLanded` first. A `targetHit` or `penaltyHit` for that arrow follows in the same tick's event list, before the next `arrowLanded` (`scoreLandings` in `engine.js`). `crowdChanged` and `volleyReady` follow the hit that caused them.
- There is no stride event. The rider's pace, jump and crash/respawn state live in the engine state the scene holds.
- Art is loaded by key from one manifest, using a Vite `import.meta.glob` of the files that exist (`src/assets/available.js`). Sounds follow the same pattern.
- `src/score/scores.js` already reads `localStorage` behind an injectable storage hook for tests. Mute storage copies that pattern.
- The 28 sounds (all ZzFX presets) are in `assets-src/sfx/`: the library JSON, an export zip, and `export/wav/` with mono 16-bit 44.1 kHz WAVs (0.03–1.3 s, 875 KB total) plus the pack's `sounds.js` / `sounds.json` helpers.

## Goals / Non-Goals

**Goals:**
- Keep the mapping from events to sounds pure and unit-tested in Node, with Phaser only at the edge.
- Make sound unable to affect a run: it reads events and state and never writes them.
- One sound player for the whole game, so mute and the unlock behave the same on every screen.

**Non-Goals:**
- A general audio engine (buses, ducking, priorities). A per-sound volume and minimum gap are enough.
- Using the pack's `sounds.js` helper at runtime. It has no mute, lock or log, and its slugs would leak into game code.

## Decisions

### 1. Play the exported WAVs, not ZzFX at runtime
Load the 28 WAVs through Phaser's loader (`this.load.audio`), with WebAudio.
- *Alternative:* vendor ZzFX (~1 KB) and synthesize from the stored parameters, so no files ship. It's smaller, but ZzFX randomizes some parameters per play, the sound would differ from what was auditioned in the arcade-sfx tool, and it adds a second audio path beside Phaser's.
- 875 KB is fine for the demo. Compression is a deploy concern (see proposal Non-goals).

### 2. Files and sources
- `src/assets/sfx/<slug>.wav`, keeping the arcade-sfx slugs as file names (`arrow-thunk-inner.wav`). The sound key is the slug in camel case (`arrowThunkInner`), so game code never depends on file names.
- Commit `assets-src/sfx/saddle-shot.sfx.json`, the library you re-import into the arcade-sfx tool to edit or re-export. Ignore `assets-src/sfx/export/` (the zip, its duplicate JSON and the pack helpers) in `.gitignore`.
- `src/audio/available.js` globs `./sfx/*.wav` like the art does. A unit test compares the glob's names (read with `fs` in Node) with the sound list in both directions.

### 3. Config: `src/config/sound.js`
- `SOUND.sounds`: `{ key: { file, volume, gapMs? } }` for all 28.
- `SOUND.rings`: band edges `{ outer: [1, 4], mid: [5, 7], inner: [8, 10] }`.
- `SOUND.strides`: ticks per hoofbeat for each pace (starting values: Trot 24, Canter 20, Gallop 16, tuned by ear in the manual check).
- `SOUND.storageKey`: `'saddle-shot.sound'`.
- `SOUND.mutedKeyCode`: `'KeyM'`.

Export it through `src/config/index.js` like the other config.

### 4. Pure mapping: `src/audio/sfxFor.js`
`soundsForTick(events) → string[]` turns one tick's events into sound keys, in order and de-duplicated:
- It walks the list, holding a "pending landing". On `arrowLanded` it flushes any earlier pending landing as `arrowMiss`, then holds the new one. `targetHit` and `penaltyHit` clear it. At the end of the list it flushes the last one.
- `targetHit` → ring band thunk, plus `bullseye` when `deadCenter`.
- `crowdChanged` with `to < from` and reason `crash` or `penalty` → `crowdGroan`. A volley spending the meter (reason `volley`) is silent; the twang covers it. Misses never move the meter. On a rise → `crowdCheer` only when the multiplier level goes up, reusing `crowdLevelUp` from `src/view/cheer.js`. A cheer on every meter rise would stack a 1.3 s sound on every inner hit.
- `fired` → `bowRelease`. A volley's three `fired` events collapse through the de-duplication.
- `drawStarted` → `bowDraw`, and the result also flags `stopDraw` for `fired` and `drawCancelled`.
- The other events map one to one, as in the spec's table. `targetMissed`, `respawned` and anything unknown map to nothing.

### 5. Hoofbeats: `src/audio/hoofbeats.js`
A pure counter, `nextHoof(counter, state) → { counter, sound | null }`, called once per engine tick from `RideScene` after `step`.
- When the rider is grounded, riding (not crashed or respawning, and the ride not over), it counts up and returns the pace's hoof sound every `SOUND.strides[pace]` ticks.
- Otherwise it resets to 0, so the first hoofbeat after landing waits a full stride; the landing sound covers that moment.
- Because it runs per engine tick, pause and hit-stop stop it with no extra code.

### 6. The player: `src/audio/player.js`
One module wraps Phaser's game-wide `SoundManager`, set up once in `BootScene` with `game.sound`.
- `play(key)` does nothing when muted or before the first input. Otherwise it applies the minimum gap, calls `sound.play(key, { volume })`, and logs the key in dev builds. It does *not* check `sound.locked`. Checked in Phaser 4.2.1 (task 1.1):
  - Phaser resumes the context from `document.body` listeners (touchstart/touchend/mousedown/mouseup/keydown).
  - It clears `locked` only on the next game step, after `context.resume()` resolves.
  - A gate on `locked` would therefore drop the confirm for the very first Enter.
  - Once our capture-phase listener has seen a gesture, Phaser's own handler resumes the context in the same event. A sound started in that gap starts a few milliseconds late, not seconds late.
- `startLoop`-style handling isn't needed. `bowDraw` keeps its `BaseSound` handle, so `stopDraw()` can stop it. `RideScene` also calls `stopDraw()` from `openPause`, and when the ride settles or shuts down.
- **First input.** A capture-phase `keydown` / `pointerdown` listener on `window`, added in Boot, sets `unlocked = true` once. Phaser does its own WebAudio unlock on the same gestures. Sounds asked for before it are dropped, never queued, because we return before calling Phaser. A WebAudio sound started on the suspended context would play as soon as the context resumes, which is why we must not call Phaser then.
- **Mute.** `toggleMute()` flips the flag, saves it through `src/audio/muteStore.js` (`load(storage)` / `save(storage, muted)`, with try/catch and storage injectable as in `scores.js`), calls `sound.stopAll()` when muting, and emits `game.events` `'sound-changed'` so open SOUND buttons relabel.
- **M key.** A `window` `keydown` listener in Boot checks `event.code === SOUND.mutedKeyCode` and ignores repeats. It is global, so every screen gets it without per-scene bindings.
- **Dev log.** In dev builds, `window.__SOUNDS__` is an array of `{ key, at }` (the ride tick when there is one, otherwise `performance.now()`). Browser tests read it and reset it with `length = 0`. In production it is not created, as with `__GAME__`.

### 7. Where sounds are triggered
- `RideScene.update`: after each `step`, `player.playAll(soundsForTick(out.events))` plus the hoofbeat. Sound runs before the view pieces, so a hit-stop that starts on a dead-center hit doesn't delay the bell.
- `Button`: `pointerover` plays `uiMove` only when `!pointer.wasTouch`, because on touch the tap would also play it. Activation plays `uiSelect` by default, and a new optional `sound` argument (`'back'`) lets QUIT and TITLE use `uiBack`.
- The Enter/Space handlers on Title, CourseIntro, BonusRange intro, Tally and GameOver play `uiSelect`. `RideScene.openPause` plays `uiBack`.
- **SOUND button:** a `Button` on Title and Pause whose label comes from `player.muted()`. It relabels on `'sound-changed'` and removes its listener on shutdown. It plays `uiSelect` after unmuting; muting is silent by definition. Positions go in `src/config/layout.js` (`title.sound`, `pause.sound`) for landscape and portrait. `tests/layout.test.js` checks that it stays on screen and doesn't overlap the other buttons.

### 8. PreloadScene
Load every sound with `this.load.audio(key, url)` alongside the art. If a file is missing (only possible mid-edit), skip it and let `play` ignore unknown keys with a dev warning, as art does with placeholders. The unit test makes this a red build long before it reaches a player.

## Risks / Trade-offs

- **Headless Chromium has no audio device.** WebAudio still runs (the context starts suspended until a gesture) → the tests assert on the dev log, not on audio output, and they make a real input first. The gate doesn't depend on `sound.locked` (decision 6), and the log records what the player *started*, decided at the Phaser call. So the tests don't depend on the headless audio context ever resuming.
- **Too many overlapping sounds at a Gallop with a volley** → per-tick de-duplication plus `gapMs` on the long sounds (cheer, groan, fanfare). Tune volumes in the manual check.
- **Global `window` listeners from Boot outlive scenes.** That is intended: one game, one page. The dev server's HMR can register them twice, so guard them with a module-level `installed` flag.
- **`crowdLevelUp` lives in `src/view/`** → importing it from `src/audio/` is fine (both are view-side, and neither is core). If it grows Phaser imports, move it to `src/util/`.
- **Phaser 4 sound API differences from 3.** Checked in task 1.1: `load.audio`, `sound.play(key, config)` (an auto-destroying sound), `sound.add`, `stopAll`, `locked`/`unlocked` and `pauseOnBlur` behave as in Phaser 3.

## Migration Plan

No data migration. The mute key is new, and an absent key means sound on. Rollback means reverting the change; the stored key is harmless if left behind.
