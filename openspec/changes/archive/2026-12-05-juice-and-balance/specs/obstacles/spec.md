## MODIFIED Requirements

### Requirement: Hitbox collision
The engine SHALL check every tick whether the rider's hitbox overlaps the hitbox of any obstacle on the run's course. Hitboxes SHALL be integer rectangles whose sizes come from the rules configuration, one for the rider and one per obstacle kind. Each obstacle kind's hitbox SHALL lie inside what its art draws in any frame of its strip, placed as the view places it, so a crash happens only when the sprites visibly touch; by default each box sits about 2 px inside the art. Pickups, targets and penalty objects SHALL NOT collide with the rider.

#### Scenario: Riding into a barrel
- **WHEN** the rider rides straight down the lane of a barrel without steering
- **THEN** a crash happens on the tick the hitboxes first overlap

#### Scenario: Passing beside an obstacle
- **WHEN** the rider rides straight down a lane next to a barrel's lane
- **THEN** no crash happens

#### Scenario: Penalty objects and pickups
- **WHEN** the rider rides over an arrow bundle
- **THEN** no crash happens

#### Scenario: Boxes inside the art
- **WHEN** an obstacle's art is delivered or changed
- **THEN** that kind's hitbox reaches no further sideways, lower or higher than any pixel its strip draws
