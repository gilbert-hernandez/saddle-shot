# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Collision search covers every rival
The rows searched around the rider for collisions SHALL include every row in which the fastest rival in the day table can overlap the rider, so a crash into a rival is never missed however far it has ridden past its written row.

#### Scenario: Fastest rival
- **WHEN** the rider rides straight into the fastest rival in the day table
- **THEN** it crashes into it, on the same tick a check of every object on the course would find
