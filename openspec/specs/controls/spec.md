# controls Specification

## Purpose
How the player's keys become the engine's per-tick input masks during a course: the key map, short taps, releasing keys on pause and focus loss, and keeping game keys from scrolling the page. Touch joins in SS-16.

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
Every held key SHALL be released when the course pauses, when the window loses focus and when the page is hidden. A key still held after Pause closes SHALL act again only once it is pressed again.

#### Scenario: Pause while steering
- **WHEN** the player holds D, presses Esc, lets go of D while paused, and resumes
- **THEN** the rider does not steer right after resuming

#### Scenario: Focus lost mid-draw
- **WHEN** the window loses focus while J is held
- **THEN** the draw is released as if J were let go

### Requirement: Game keys don't scroll the page
The arrow keys and Space SHALL NOT scroll or otherwise act on the page while the game has focus.

#### Scenario: Page taller than the window
- **WHEN** the page can scroll and the player presses ↓ and Space in a course
- **THEN** the page does not scroll
