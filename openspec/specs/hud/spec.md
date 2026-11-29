# hud Specification

## Purpose
What the overlay on top of a course shows while it is played, and that every value on it follows the engine's state, so the player always sees the real score, arrows, horseshoes and pace.

## Requirements

### Requirement: Minimal HUD
While a course runs, the HUD SHALL show the day, the score, the arrows left in the quiver, the horseshoes left and the current pace (Trot, Canter or Gallop), each read from the course's engine state every frame. After a dry draw the quiver SHALL briefly show EMPTY. The HUD SHALL NOT show values for features that don't exist yet.

#### Scenario: Values follow the engine
- **WHEN** the rider spurs to Canter, fires an arrow that scores 7 and crashes once
- **THEN** the HUD shows CANTER, a score 7 higher than before, one arrow fewer and one horseshoe fewer

#### Scenario: No stub values
- **WHEN** a course is running
- **THEN** no crowd value is shown on the HUD
