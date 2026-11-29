# hud Specification

## Purpose
What the overlay on top of a course shows while it is played, and that every value on it follows the engine's state, so the player always sees the real score, arrows, horseshoes and pace.

## Requirements

### Requirement: Minimal HUD
While a course or a Bonus Range runs, the HUD SHALL show the day (or RANGE during a Bonus Range), the run score (the score carried from earlier days and ranges plus the current course's or range's score so far), the arrows left in the quiver, the horseshoes left (one icon each, up to the configured cap), the current pace (Trot, Canter or Gallop), the crowd multiplier, a crowd meter filled in proportion to the meter, and `ROYAL VOLLEY` while one is ready, each read from the engine state and the tournament every frame. During a Bonus Range it SHALL also show the time left, in whole seconds, counting down from the time limit. After a dry draw the quiver SHALL briefly show EMPTY. The HUD SHALL NOT show values for features that don't exist yet.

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
