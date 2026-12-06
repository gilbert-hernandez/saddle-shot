# Proposal

## Why

Vikunja: **SS-19** (Sound & music, optional). Target version: **0.2.2** (patch bump). With art (0.2.0) and juice (0.2.1) in, the game is silent. Every shot, hit, crash and crowd change reads only by eye, and the bow's draw, the most important timing in the game, has no feedback at all. The 28 sound effects are already made: they were generated with the arcade-sfx MCP on 2026-12-05 and sit untracked in `assets-src/sfx/`. Each preset's note names the engine event it belongs to. What's missing is the code that plays them and a way to turn them off.

## What Changes

- **Sound effects for the ride,** played from the engine events the scenes already receive, so the engine, scores, runs and replays don't change:
  - Hoofbeats per stride, with a different clop for each pace (Trot, Canter, Gallop). They stop while airborne, after a crash until the respawn, and once the ride has ended.
  - Bow: a creak while drawing (stopped on fire or cancel), a twang on release, a dry click when drawing with an empty quiver.
  - Arrows: a straw thunk by ring band (rings 1–4, 5–7, 8–10), a bell layered on top for dead center, and a soft thud for a miss in the grass.
  - Rider: jump, landing, mud splash, crash, spur jingle (pace up) and rein (pace down).
  - Crowd: cheer when the multiplier rises, groan when it drops, a herald fanfare when a Royal Volley is ready, and a sting for hitting a penalty object.
  - Pickups: arrow bundle collected.
  - Flow: course clear, game over (out of horseshoes), and time up in a Bonus Range.
- **UI sounds:** a soft tick when the pointer moves onto a menu button, a confirm on a press (START, RESUME, CONTINUE…), and a back sound when the pause menu opens and on QUIT.
- **Mute toggle:** M on any screen, plus a SOUND: ON / SOUND: OFF button on the title screen and the pause menu (so touch players can reach it). The choice is remembered per browser in `localStorage`. Sound is on by default.
- **No sound before the first input.** Nothing plays until the player's first key, click or tap, and sounds that would have played before then are dropped, not queued.
- **The sounds become project files.** The 28 WAVs move to `src/assets/sfx/`, the arcade-sfx library JSON (the editable source) is committed under `assets-src/sfx/`, and one sound list in config names every sound by key. A unit test keeps the list and the files in step.

## Non-goals

- **Music** (title and course loops). Dropped from SS-19 for now (decided on the ticket); sound effects only.
- A volume slider or settings menu. On/off only.
- Spatial or stereo panning, pitch variation, or ducking. Each sound plays as exported, at a set volume per sound from config.
- New art. The mute button reuses `ui_button`.
- Compressing the sounds to OGG/MP3. The WAVs total ~875 KB, acceptable for the demo; a later deploy ticket (SS-20) can revisit it.
- Any engine, rules or score change. `rulesVersion` stays put.

## Capabilities

### New Capabilities
- `sound`: the sound list and files, which engine and UI events play which sounds, hoofbeat cadence, the mute toggle and its memory, and the first-input unlock.

### Modified Capabilities
- `game-flow`: the pause menu gains a SOUND button next to RESUME, RESTART and QUIT.
- `browser-testing`: browser tests cover sound: the played-sound log for a ride, the mute toggle surviving a reload, and silence before the first input.

## Impact

- **New code:** `src/audio/` with a pure event-to-sound mapping (unit-tested without Phaser), mute storage (same storage hook pattern as `src/score/scores.js`), and a small Phaser sound player that loads the sounds, honours mute and the lock, and plays by key.
- **Config:** a new `src/config/sound.js`: the sound list (key, file, volume), the ring bands and the hoofbeat cadence per pace.
- **Scenes:** `PreloadScene` loads the sounds; `RideScene` sends its events to the player and runs the hoofbeats; `Button` plays the UI sounds; `TitleScene` and `PauseScene` get the SOUND button; M toggles mute everywhere. `src/config/layout.js` places the new button in both orientations.
- **Assets:** `src/assets/sfx/*.wav` (28 files, ~875 KB); `assets-src/sfx/saddle-shot.sfx.json`. The export zip and the duplicate export JSON stay out of git.
- **Tests:** unit tests for the mapping, the cadence, mute storage, and the list-to-files check. Browser tests read a dev-only log of played sounds.
- **Docs:** README (sound, the M key, how to regenerate the sounds), the controls hint, CHANGELOG, and the SS-19 ticket.
