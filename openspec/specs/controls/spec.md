# controls Specification

## Purpose
How the player's keys and touches become the engine's per-tick input masks during a ride: the key map, the touch controls (SS-16), short taps, releasing keys and touches on pause and focus loss, and keeping game keys and touch gestures from scrolling or zooming the page.

## Requirements

### Requirement: Keyboard map
During a course, keys SHALL map to engine input bits by key position, from one control table in config: A or ← steer left, D or → steer right, W or ↑ spur, S or ↓ rein, J draw left, K draw right, Space jump. Esc SHALL open Pause. Two keys for the same bit SHALL act as one, and other keys SHALL do nothing.

#### Scenario: Draw with J and K
- **WHEN** the player holds J for half a second in a course and lets go, then does the same with K
- **THEN** one arrow is fired to the left and then one to the right

#### Scenario: Old draw keys
- **WHEN** the player holds Q or E in a course
- **THEN** no draw starts

#### Scenario: Either steering key
- **WHEN** the player holds A, then releases it and holds ←
- **THEN** the rider steers left both times

#### Scenario: Both draw keys together
- **WHEN** J and K are pressed on the same tick while the bow is ready
- **THEN** no draw starts, as the bow's rules say for both draw bits

### Requirement: Taps reach the engine
A key pressed and released between two ticks SHALL still set its bit for the next tick. A key held down SHALL set its bit on every tick until released. A key pressed again while its bit was set on the previous tick SHALL have its bit left out for one tick, so the engine sees both presses. Keyboard auto-repeat SHALL NOT count as new presses.

#### Scenario: Quick tap
- **WHEN** W is pressed and released within a single frame at Trot
- **THEN** the pace becomes Canter

#### Scenario: Quick double tap
- **WHEN** W is tapped twice in quick succession at Trot, the second tap arriving right after the tick that took the first
- **THEN** the pace becomes Gallop

#### Scenario: Auto-repeat
- **WHEN** W is held long enough for the system to repeat it, at Trot
- **THEN** the pace becomes Canter once

### Requirement: No stuck keys
Every held key and every touch SHALL be released when the course pauses, when the window loses focus and when the page is hidden. A key or touch still held after Pause closes SHALL act again only once it is pressed again (for a touch: lifted and touched again).

#### Scenario: Pause while steering
- **WHEN** the player holds D, presses Esc, lets go of D while paused, and resumes
- **THEN** the rider does not steer right after resuming

#### Scenario: Focus lost mid-draw
- **WHEN** the window loses focus while J is held
- **THEN** the draw is released as if J were let go

#### Scenario: Touch held through pause
- **WHEN** the player holds the R button, the pause menu opens, and the player resumes without lifting
- **THEN** no draw continues after resuming until R is lifted and touched again

### Requirement: Game keys don't scroll the page
The arrow keys and Space SHALL NOT scroll or otherwise act on the page while the game has focus. Touch gestures on the game (drags, pinches, double taps and long presses) SHALL NOT scroll or zoom the page, select text or open the browser's context menu.

#### Scenario: Page taller than the window
- **WHEN** the page can scroll and the player presses ↓ and Space in a course
- **THEN** the page does not scroll

#### Scenario: Touch gestures on a phone
- **WHEN** on a touch device the player drags, double taps, pinches and long presses on the game
- **THEN** the page doesn't scroll or zoom, no text is selected and no context menu opens

### Requirement: Touch controls
During a ride, touch SHALL control the rider with the same engine input bits as the keyboard:
- a thumb stick in a steer zone on the left, centered where the touch begins, that holds steer left or right while dragged sideways past a dead zone, and holds spur while dragged up or rein while dragged down past a pace threshold;
- hold-to-draw L and R buttons and a jump button on the right, each holding its bit while touched;
- a pause button that opens the pause menu, as Esc does, when the touch on it is released.

Touch SHALL feed the same input as the keys, so the engine gets the same per-tick masks, with the same rules for short taps, double taps and two sources for one bit. A touch SHALL keep what it controls while it drifts outside its zone or button, until it lifts. Several touches at once SHALL all count. Thresholds and zones SHALL come from config and the layout. The thumb stick and the L, R and jump buttons SHALL be drawn and act only on a touch device (a phone or tablet, whose primary pointer is a finger), in either orientation, or once the screen has been touched; a desktop browser SHALL NOT draw them, even in a portrait window. The pause button SHALL be drawn on every device and SHALL also open the pause menu on a mouse click.

#### Scenario: Steer by thumb
- **WHEN** the player touches the steer zone and drags 30 px left, holds, then lifts
- **THEN** the rider steers left while the thumb is held and stops steering when it lifts

#### Scenario: Inside the dead zone
- **WHEN** the player touches the steer zone and drags 5 px right
- **THEN** the rider doesn't steer

#### Scenario: Spur twice by thumb
- **WHEN** at Trot the player drags up past the pace threshold, brings the thumb back to the middle, and drags up again
- **THEN** the pace becomes Canter, then Gallop

#### Scenario: Holding up spurs once
- **WHEN** at Trot the player drags up past the pace threshold and holds it there for two seconds
- **THEN** the pace becomes Canter and no faster

#### Scenario: Draw by button
- **WHEN** the player holds the L button for half a second and lets go, then does the same with R
- **THEN** one arrow is fired to the left and then one to the right

#### Scenario: Steer, draw and jump at once
- **WHEN** the player holds a drag to the right, holds R, and taps jump
- **THEN** the rider steers right, draws right and jumps, all in the same ride

#### Scenario: Thumb slides off the draw button
- **WHEN** the player holds L and slides the touch off the button without lifting
- **THEN** the draw continues, and the arrow is fired when the touch lifts

#### Scenario: Same masks as keys
- **WHEN** a ride played by touch is recorded and its record is replayed
- **THEN** the replay gives the same score, events and fingerprint as the ride

#### Scenario: Keys and touch together
- **WHEN** the player holds J and touches the L button, then lets go of J while still touching L
- **THEN** one draw continues until the touch on L lifts, and one arrow is fired

#### Scenario: Pause button
- **WHEN** the player taps the pause button during a course
- **THEN** the pause menu opens over the stopped course

#### Scenario: Desktop browser
- **WHEN** the game runs in a desktop browser with a mouse, in a landscape window or a narrow portrait window
- **THEN** only the pause button is drawn, a click on it opens the pause menu, and the portrait strip under the playfield stays empty

#### Scenario: Phone or tablet
- **WHEN** the game runs on a phone or tablet, held either way
- **THEN** the touch controls are drawn
