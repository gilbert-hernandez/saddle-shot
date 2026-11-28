# Spec Delta

## MODIFIED Requirements

### Requirement: Object legend
The legend SHALL map each symbol to an object kind, a category and a size in rows. The categories SHALL be obstacle, pickup, target and penalty. It SHALL include at least: hay, fence and loose chicken (jumpable obstacles), barrel, cart, squire, loose pig and rival rider (blocking obstacles, the cart two rows long), mud (an obstacle that neither blocks nor needs a jump), arrow bundle (pickup), large and small target butts (targets), and spectator, herald and banner (penalty objects). Loose chickens, loose pigs and rival riders SHALL be marked as moving, and each moving kind SHALL list the tiles it blocks around the tile it is written on, for each direction it can come from. Obstacles and pickups SHALL sit only on the 3 trail columns; targets and penalty objects SHALL sit only on the verges. Two objects SHALL NOT share a tile.

#### Scenario: Obstacle on a verge
- **WHEN** a segment puts a barrel outside the trail columns
- **THEN** checking it fails naming the segment, the row and the column

#### Scenario: Target on the trail
- **WHEN** a segment puts a target butt on a trail column
- **THEN** checking it fails naming the segment, the row and the column

#### Scenario: Overlapping cart
- **WHEN** a cart's second row lands on another object or past the segment's top
- **THEN** checking it fails naming the segment and the cart's position

#### Scenario: Moving kinds
- **WHEN** the legend is loaded
- **THEN** chicken, pig and rival are marked as moving with blocked tiles for both directions, and no other kind is

### Requirement: Seeded course building
Building a course SHALL take a day (1 to 7) and a seed (an unsigned 32-bit integer) and SHALL give plain integer data: the day, the seed, the segment ids in order, the length in rows, and the placed objects, each with its kind, category, column, row from the course start and size, sorted by row and then column. Each moving object SHALL also have a direction, left or right, drawn from the course's generator; a rival rider written on a trail edge column SHALL always get the direction that starts it on the trail. The same day and seed SHALL always give an identical course, in browsers and in Node. Building SHALL draw random numbers only from a generator seeded from the seed and the day, and SHALL NOT use or change any run state. An invalid day or seed SHALL be rejected with an error naming it.

#### Scenario: Same day and seed
- **WHEN** a course is built twice for the same day and seed
- **THEN** both results are identical

#### Scenario: Different seeds
- **WHEN** courses are built for the same day with 50 different seeds
- **THEN** at least two of them have different segment orders

#### Scenario: Different days, same seed
- **WHEN** Day 1 and Day 2 are built with the same seed
- **THEN** each uses only its own day's pool

#### Scenario: Invalid input
- **WHEN** a course is built for day 0, day 8, a fractional day or a negative seed
- **THEN** building throws an error naming the bad value

#### Scenario: Integer-only result
- **WHEN** any built course is inspected
- **THEN** every number in it is an integer

#### Scenario: Seeded directions
- **WHEN** Day 4 is built for 50 seeds
- **THEN** every moving object has a direction, both directions occur, and rivals on edge columns always start on the trail

### Requirement: Passable courses
Every segment and every built course SHALL leave the rider a way through: a route up the trail, one column wide, that never enters a blocking obstacle or a tile a blocking moving obstacle blocks, moves at most one column sideways at a time and only where both columns are free of obstacles for the configured lane-change rows, and meets jumpable obstacles (including the tiles a jumpable moving obstacle blocks) at least the configured jump gap apart. A segment SHALL pass with every moving obstacle's blocked tiles taken for both directions at once; a built course SHALL pass with the directions it was given. The first and last seam rows of every segment SHALL have no obstacles on the trail, so any two segments can be joined. Targets on the same side SHALL be at least the configured target gap apart. All of these distances SHALL come from the rules configuration.

#### Scenario: Wall of barrels
- **WHEN** a segment has a row with blocking obstacles across all 3 trail columns
- **THEN** checking it fails naming the segment and the row

#### Scenario: Jumpable row
- **WHEN** a segment has a row of hay across all 3 trail columns, with clear rows around it
- **THEN** checking it passes

#### Scenario: Jumps too close
- **WHEN** the only route meets two jumpable obstacles closer than the jump gap
- **THEN** checking it fails naming the segment and the rows

#### Scenario: Busy seam
- **WHEN** a segment has an obstacle in its first or last seam rows
- **THEN** checking it fails naming the segment

#### Scenario: Pig closes the only lane
- **WHEN** a segment has barrels in two trail columns and a pig whose blocked tiles cover the third column in either direction
- **THEN** checking it fails naming the segment and the row

#### Scenario: Checker matches the engine
- **WHEN** the real engine rides straight down each trail lane past each kind of moving obstacle, in each direction
- **THEN** it crashes (or, for a jumpable one, would crash on the ground) in the obstacle's written column, and never in a lane the legend leaves open

#### Scenario: All built courses pass
- **WHEN** every day's course is built for 200 seeds
- **THEN** every course passes the same checks as a single segment
