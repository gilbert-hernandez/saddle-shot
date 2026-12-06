# obstacles Specification

## Purpose
Defines how the rider meets obstacles on a course: which ones must be jumped or steered around, what mud does, how scripted moving obstacles behave, and what a crash costs, all as deterministic engine rules.

## Requirements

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

### Requirement: Jumpable and blocking obstacles
Hay, fences and loose chickens SHALL be jumpable: they crash the rider only while it is on the ground. Barrels, carts, squires, loose pigs and rival riders SHALL be blocking: they crash the rider whether it is on the ground or airborne.

#### Scenario: Jumping hay
- **WHEN** the rider is airborne for the whole time its hitbox overlaps a hay bale
- **THEN** no crash happens

#### Scenario: Landing on a fence
- **WHEN** the rider is on the ground while its hitbox overlaps a fence
- **THEN** a crash happens

#### Scenario: Jumping a barrel
- **WHEN** the rider is airborne while its hitbox overlaps a barrel
- **THEN** a crash happens

### Requirement: Mud
Mud SHALL NOT cause a crash. While the rider is on the ground and its hitbox overlaps mud, its forward speed SHALL be capped at the configured mud speed, which is above zero and below the Trot speed. After the rider leaves the mud, its speed SHALL ease back to its pace's speed at the normal easing rate. An airborne rider SHALL NOT be slowed. Entering mud SHALL emit an `enteredMud` event once per patch.

#### Scenario: Riding through mud at Gallop
- **WHEN** the rider rides onto mud at Gallop
- **THEN** its forward speed equals the mud speed while it overlaps the mud, and rises again toward the Gallop speed afterward

#### Scenario: Jumping over mud
- **WHEN** the rider is airborne for the whole time it overlaps mud
- **THEN** its speed is unchanged and no `enteredMud` event is emitted

### Requirement: Scripted moving obstacles
Loose chickens and pigs SHALL run sideways across the trail, from one verge to the other. Rival riders SHALL ride up the trail more slowly than the player and move one lane sideways before the player reaches them. A rival's forward speed, as a share of the ground the rider covers, SHALL be its day's rival speed from the day table, given to it when the course is built. Each moving obstacle SHALL be placed in a segment at the tile where the rider meets it, and its direction SHALL be chosen when the course is built. Its position SHALL depend only on the course and the rider's distance along it, so the same course and distance always put it in the same place. Speeds and timings SHALL come from the rules configuration and the day table.

#### Scenario: Chicken at its meeting tile
- **WHEN** the rider's distance reaches a chicken's row
- **THEN** the chicken is in the column it was written in

#### Scenario: Chicken before the rider arrives
- **WHEN** the rider is several rows short of a chicken that runs to the right
- **THEN** the chicken is further left than its written column

#### Scenario: Rival cutting across
- **WHEN** the rider approaches a rival from several rows back
- **THEN** the rival starts one column to the side, has moved into its written column before the hitboxes can overlap, and the gap between them shrinks more slowly than the rider's own forward speed

#### Scenario: Faster rivals later
- **WHEN** the rider is 6 rows short of a rival's row on Day 4 and on Day 7
- **THEN** the Day 7 rival is nearer the rider than the Day 4 rival (it rides more of the way itself), both meet the rider at their row, and past it the Day 7 rival stays alongside for longer

#### Scenario: Same position on replay
- **WHEN** a moving obstacle's position is computed twice for the same course and distance
- **THEN** both positions are identical

### Requirement: Crash and respawn
A crash SHALL cost one horseshoe, emit a `crashed` event naming the obstacle kind and the horseshoes left, and start a crash state of a configured number of ticks during which the world does not scroll and input is ignored. When the crash state ends, the rider SHALL restart a configured number of rows back (never before the course start), at Trot speed, in the middle of the lane it was nearest, with no sideways speed, jump or cooldown, and a `respawned` event SHALL be emitted. After respawning, the rider SHALL be invulnerable for at least a configured number of ticks and until its hitbox overlaps no obstacle. While invulnerable it SHALL NOT crash.

#### Scenario: Crash costs a horseshoe
- **WHEN** the rider crashes with 3 horseshoes
- **THEN** it has 2, and that tick's events contain one `crashed` with the obstacle kind and 2 horseshoes left

#### Scenario: Frozen during the crash
- **WHEN** steering, spur and jump are held during the crash state
- **THEN** the rider and the distance do not change until the crash state ends

#### Scenario: Restart a short distance back
- **WHEN** the crash state ends
- **THEN** the distance is the configured number of rows less than where the crash happened (or 0), the pace is Trot and a `respawned` event is emitted

#### Scenario: Invulnerable through the same obstacle
- **WHEN** the rider respawns and rides straight back into the obstacle it crashed on
- **THEN** it passes through without crashing, and its invulnerability ends only after it is clear

### Requirement: Horseshoes
A run SHALL start with the configured number of horseshoes, 3 by default. When a crash takes the last horseshoe, the state SHALL record that the run is over and an `outOfHorseshoes` event SHALL be emitted on that tick. Once the run is over, further ticks SHALL only finish the crash state: the rider SHALL NOT respawn, the world SHALL NOT scroll and no further crashes SHALL happen.

#### Scenario: Losing the last horseshoe
- **WHEN** the rider crashes three times from the start of a run
- **THEN** after the third crash the run is over, it has 0 horseshoes, and that tick's events contain `crashed` and `outOfHorseshoes`

#### Scenario: Nothing happens after the end
- **WHEN** a run that is over is stepped 600 more times with any input
- **THEN** the distance, horseshoes and rider position never change and no `respawned` event is emitted

### Requirement: Collision search covers every rival
The rows searched around the rider for collisions SHALL include every row in which the fastest rival in the day table can overlap the rider, so a crash into a rival is never missed however far it has ridden past its written row.

#### Scenario: Fastest rival
- **WHEN** the rider rides straight into the fastest rival in the day table
- **THEN** it crashes into it, on the same tick a check of every object on the course would find
