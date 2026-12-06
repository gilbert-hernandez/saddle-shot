# hud Specification

## Purpose
What the overlay on top of a course shows while it is played, and that every value on it follows the engine's state, so the player always sees the real score, arrows, horseshoes and pace.

## Requirements

### Requirement: Minimal HUD
While a course or a Bonus Range runs, the HUD SHALL show the day (or RANGE during a Bonus Range), the run score (the score carried from earlier days and ranges plus the current course's or range's score so far), the arrows left in the quiver with the arrow icon, the horseshoes left (one icon each, up to the configured cap), the current pace (Trot, Canter or Gallop) with its pace icon frame, the crowd multiplier, a crowd meter filled in proportion to the meter, `ROYAL VOLLEY` while one is ready, and a draw meter, each read from the engine state and the tournament every frame and each in its own place: on its own row in the side panels in landscape, and in the top bar above the playfield in portrait. The draw meter SHALL read `DRAW L` or `DRAW R` for the side being drawn while a draw is in progress, with a bar filled in proportion to the draw strength and full at full draw; with no draw in progress (and while the rider crashes) it SHALL read `DRAW` with an empty bar. During a Bonus Range it SHALL also show the time left, in whole seconds, counting down from the time limit. After a dry draw the quiver SHALL briefly show EMPTY. The HUD SHALL NOT show values for features that don't exist yet. When the screen switches orientation the HUD SHALL move to the new arrangement and keep showing the same values.

#### Scenario: Values follow the engine
- **WHEN** the rider spurs to Canter, fires an arrow that scores 7 and crashes once
- **THEN** the HUD shows CANTER, a score 7 higher than before, one arrow fewer and one horseshoe fewer

#### Scenario: No stub values
- **WHEN** a course is running
- **THEN** every value on the HUD comes from the engine state or the tournament, nothing is shown for features that don't exist yet (tally lines), and no timer is shown

#### Scenario: Run score on a later day
- **WHEN** Day 2 starts after a Day 1 score of 140 and Day 1 range points of 85
- **THEN** the HUD shows SCORE 225, and a hit worth 8 makes it SCORE 233

#### Scenario: More than three horseshoes
- **WHEN** a day starts with 5 horseshoes
- **THEN** the HUD shows 5 horseshoe icons, and one fewer after a crash

#### Scenario: Crowd follows the engine
- **WHEN** the meter rises from 2 to 3
- **THEN** the HUD's crowd text changes from ×1 to ×2 and the meter bar grows

#### Scenario: Volley shown while ready
- **WHEN** a Royal Volley is called and later fired
- **THEN** the HUD shows ROYAL VOLLEY from the call until the release and not after

#### Scenario: Range timer
- **WHEN** a Bonus Range with an 18-second limit starts and the rider rides for 5 seconds
- **THEN** the HUD shows RANGE and the time left goes from 18 to 13

#### Scenario: Horseshoes steady in a range
- **WHEN** the rider crashes in a Bonus Range holding 3 horseshoes
- **THEN** the HUD still shows 3 horseshoe icons

#### Scenario: Draw meter fills
- **WHEN** the player holds J from the start of a draw to past full draw, then releases
- **THEN** the HUD's draw meter reads DRAW L, its bar grows with the draw and is full at full draw, and after the release it reads DRAW with an empty bar

#### Scenario: Right-side draw
- **WHEN** the player holds K
- **THEN** the HUD's draw meter reads DRAW R

#### Scenario: Icons beside quiver and pace
- **WHEN** the rider spurs from Trot to Canter
- **THEN** the arrow icon shows beside the quiver count and the pace icon switches from the trot frame to the canter frame

#### Scenario: Portrait top bar
- **WHEN** a course runs on a portrait screen
- **THEN** the day, score, quiver, horseshoes, pace, crowd and draw meter all show in the top bar above the playfield, and nothing of the HUD covers the playfield

#### Scenario: Rotation keeps the values
- **WHEN** the screen turns from landscape to portrait during a course with SCORE 233 and 9 arrows
- **THEN** the top bar shows SCORE 233 and QUIVER 9

### Requirement: Text readable on the art
Text drawn on delivered parchment art (the HUD side panels and top bar, the Tally and end screen panels, and menu buttons) SHALL use the configured ink colors (text, muted and accent) from the SS-21 palette. On a placeholder panel the light text colors SHALL stay. Text drawn over the delivered title background SHALL have an ink outline.

#### Scenario: Ink on parchment
- **WHEN** the HUD, the Tally or the end screen is shown with its panel art delivered
- **THEN** its text is drawn in the ink colors

#### Scenario: Light text on placeholders
- **WHEN** a panel's art is a placeholder (dev `?placeholders=` flag)
- **THEN** the text on it keeps the light colors

#### Scenario: Outlined over the title art
- **WHEN** the title screen is shown with its background art delivered
- **THEN** the best score, the hints and the version label have an ink outline

### Requirement: Crowd meter flash
When the crowd multiplier goes up a level, the HUD's crowd multiplier and crowd meter SHALL flash for a short configured time, in both orientations. A meter change that leaves the multiplier the same, or lowers it, SHALL NOT flash. The flash SHALL follow the engine's `crowdChanged` events and SHALL still play while the browser prefers reduced motion.

#### Scenario: Level-up flash
- **WHEN** the meter rises from 2 to 3 and the multiplier goes from ×1 to ×2
- **THEN** the HUD shows ×2 and the crowd meter flashes for the configured time

#### Scenario: Drop doesn't flash
- **WHEN** a crash drops the multiplier from ×3 to ×1
- **THEN** the HUD shows ×1 without a flash
