# sound Specification

## Purpose
Defines the game's sound effects: which sounds exist, which ride and menu events play them, the hoofbeat cadence, the mute toggle and its memory, and the rule that nothing plays before the player's first input.

## Requirements

### Requirement: Sound list
Every sound the game plays SHALL be declared once in config with its key, its WAV file and its volume, and game code SHALL play sounds only by key. Each declared file SHALL exist in the project's sound folder, and every WAV in that folder SHALL be declared. The sounds SHALL be original, made with the arcade-sfx MCP, and the editable sound library they were exported from SHALL be kept in the repository.

#### Scenario: File missing
- **WHEN** a sound is declared whose WAV isn't in the sound folder
- **THEN** the unit tests fail and name the file

#### Scenario: Undeclared file
- **WHEN** the sound folder holds a WAV that no sound declares
- **THEN** the unit tests fail and name the file

### Requirement: Ride sounds
During a course or Bonus Range, engine events SHALL play these sounds. Playing them SHALL NOT change the engine state, the score or the run record.

| Event | Sound |
| --- | --- |
| A draw starts | bow creak, stopped when the arrow is fired, the draw is cancelled, the ride is paused or the ride ends |
| An arrow is fired | string twang (once for a Royal Volley's three arrows) |
| Drawing with an empty quiver | dry click |
| An arrow hits a target, rings 1–4 | outer thunk |
| An arrow hits a target, rings 5–7 | mid thunk |
| An arrow hits a target, rings 8–10 | inner thunk |
| An arrow hits dead center | inner thunk and a bell |
| An arrow lands on no target and no penalty object | miss thud |
| An arrow hits a penalty object | penalty sting |
| Pace goes up / down | spur jingle / rein |
| Jump / landing | take-off whoosh / landing |
| Riding into mud | splash |
| A crash | crash |
| The crowd multiplier rises a level | cheer |
| The crowd meter drops after a crash or a penalty hit (not when a Royal Volley spends it) | groan |
| A Royal Volley becomes ready | herald fanfare |
| An arrow bundle is picked up | pickup |
| The course or range is finished | course clear |
| The last horseshoe is lost | game over horn |
| A Bonus Range's clock runs out | time-up horn |

The same sound SHALL play at most once per engine tick. A sound SHALL NOT start again within its configured minimum gap of its last start.

#### Scenario: Ring bands
- **WHEN** arrows hit targets in rings 3, 6 and 9 on different ticks
- **THEN** the outer, mid and inner thunks play in that order

#### Scenario: Dead center
- **WHEN** an arrow hits a target dead center
- **THEN** the inner thunk and the bell play, and the miss thud doesn't

#### Scenario: Miss
- **WHEN** an arrow lands in the grass with no target or penalty object under it
- **THEN** the miss thud plays

#### Scenario: Royal Volley
- **WHEN** a Royal Volley's three arrows are fired and all three hit outer rings on the same tick
- **THEN** one twang and one outer thunk play

#### Scenario: Volley spent
- **WHEN** the player fires a ready Royal Volley and the crowd meter drops as it is spent
- **THEN** the twang plays and the groan doesn't

#### Scenario: Draw cancelled by a crash
- **WHEN** the rider crashes while drawing
- **THEN** the bow creak stops and the crash plays

#### Scenario: Replay unchanged
- **WHEN** the same seed and inputs are ridden with sound on and with sound muted
- **THEN** both runs end with the same engine state, score and run record

### Requirement: Hoofbeats
While a course or Bonus Range is riding, a hoofbeat SHALL play once per stride, with a different sound and stride length for each pace (Trot, Canter, Gallop) set in config. Strides SHALL be counted in engine ticks, so they stop while the ride is paused or held by hit-stop. No hoofbeat SHALL play while the rider is airborne, from a crash until the respawn, or once the ride has ended.

#### Scenario: Gallop is quicker
- **WHEN** the rider rides for 5 seconds at a Trot and then 5 seconds at a Gallop
- **THEN** the gallop hoofbeat plays, and more often per second than the trot hoofbeat did

#### Scenario: Silent in the air
- **WHEN** the rider jumps
- **THEN** no hoofbeat plays from take-off until landing, and the landing sound plays

#### Scenario: Paused
- **WHEN** the pause menu is open
- **THEN** no hoofbeat plays

### Requirement: Menu sounds
Moving a mouse pointer onto a menu button SHALL play a tick. Pressing a menu button, or confirming a screen with Enter or Space, SHALL play a confirm sound. Opening the pause menu and leaving for the title screen (QUIT, TITLE) SHALL play a back sound instead of the confirm.

#### Scenario: Start from the title
- **WHEN** the player presses Enter on the title screen
- **THEN** the confirm sound plays and the course intro shows

#### Scenario: Pause and quit
- **WHEN** the player presses Esc during a course, then QUIT
- **THEN** the back sound plays when the menu opens and again on QUIT

### Requirement: Mute toggle
M SHALL toggle sound on and off on every screen. The title screen and the pause menu SHALL show a SOUND button, labelled SOUND: ON or SOUND: OFF, that toggles it too and is placed for both landscape and portrait. Muting SHALL stop every sound that is playing. The choice SHALL be saved in the browser's local storage and used on the next visit. Sound SHALL be on when nothing is saved. When local storage can't be read or written, the toggle SHALL still work for the visit.

#### Scenario: Muted and reloaded
- **WHEN** the player presses SOUND: ON on the title screen and reloads the page
- **THEN** the button reads SOUND: OFF and no sound plays during a course

#### Scenario: M during a course
- **WHEN** the player presses M during a course
- **THEN** sound stops and the course keeps running, and M again turns it back on

#### Scenario: No storage
- **WHEN** local storage throws on every access and the player presses M
- **THEN** sound turns off for the visit, with no error

### Requirement: No sound before the first input
No sound SHALL play until the player's first key press, click or tap on the page. Sounds that would have played before it SHALL be dropped, not played late.

#### Scenario: Idle title
- **WHEN** the page loads and the player does nothing
- **THEN** no sound plays

#### Scenario: First input
- **WHEN** the player's first input is Enter on the title screen
- **THEN** the confirm sound plays, and the sounds dropped before it don't play
