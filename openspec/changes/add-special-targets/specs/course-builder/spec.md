## MODIFIED Requirements

### Requirement: Object legend
The legend SHALL map each symbol to an object kind, a category and a size in rows. The categories SHALL be obstacle, pickup, target and penalty. It SHALL include at least: hay, fence and loose chicken (jumpable obstacles), barrel, cart, squire, loose pig and rival rider (blocking obstacles, the cart two rows long), mud (an obstacle that neither blocks nor needs a jump), arrow bundle (pickup), large and small target butts, pennants, swinging targets, cart-mounted targets (two rows long) and rider-carried targets (targets), and spectator, herald and banner (penalty objects). Special targets SHALL use capital-letter symbols. Loose chickens, loose pigs and rival riders SHALL be marked as moving obstacles, and each SHALL list the tiles it blocks around the tile it is written on, for each direction it can come from. Swinging, cart-mounted and rider-carried targets SHALL be marked as moving targets, with no blocked tiles. Obstacles and pickups SHALL sit only on the 3 trail columns; targets and penalty objects SHALL sit only on the verges. Two objects SHALL NOT share a tile.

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
- **THEN** chicken, pig and rival are marked as moving obstacles with blocked tiles for both directions, swinging, cart and carried targets are marked as moving targets with no blocked tiles, and no other kind is marked as moving

### Requirement: Day table
There SHALL be one day table entry for each of the 7 days, each giving the course length in rows, a weighted pool of segment ids, the most busy segments that may follow one another before a calm one, and the object kinds allowed that day. Every pool SHALL contain at least one calm and two busy segments and name only existing segments, and every segment in a day's pool SHALL use only that day's allowed kinds. Later days SHALL be at least as long as earlier ones. By default pennants SHALL be allowed from Day 2, swinging targets from Day 3, cart-mounted targets from Day 4 and rider-carried targets from Day 5, and each day that allows a special target SHALL have at least one segment using it in its pool.

#### Scenario: Seven days
- **WHEN** the day table is loaded
- **THEN** it has entries for Day 1 to Day 7 and no others

#### Scenario: Disallowed kind
- **WHEN** a day's pool includes a segment with a kind that day doesn't allow
- **THEN** the day table tests fail naming the day, the segment and the kind

#### Scenario: Special targets by day
- **WHEN** the day table is loaded
- **THEN** Day 1 allows no special target, Days 1-4 don't allow rider-carried targets, and every day from 5 to 7 has a segment with a rider-carried target in its pool

### Requirement: Seeded course building
Building a course SHALL take a day (1 to 7) and a seed (an unsigned 32-bit integer) and SHALL give plain integer data: the day, the seed, the segment ids in order, the length in rows, and the placed objects, each with its kind, category, column, row from the course start and size, sorted by row and then column. Each moving object SHALL also have a direction, left or right, drawn from the course's generator; a rival rider written on a trail edge column SHALL always get the direction that starts it on the trail. Each swinging and cart-mounted target SHALL also have a phase, an integer within its motion's cycle, drawn from the same generator after every direction has been drawn, so a course with no special targets draws exactly the same numbers as one built before special targets existed. The same day and seed SHALL always give an identical course, in browsers and in Node. Building SHALL draw random numbers only from a generator seeded from the seed and the day, and SHALL NOT use or change any run state. An invalid day or seed SHALL be rejected with an error naming it.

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

#### Scenario: Seeded phases
- **WHEN** Day 7 is built for 50 seeds
- **THEN** every swinging and cart target has a phase within its cycle, at least two phases differ across the seeds, and rider-carried targets have no phase

#### Scenario: Directions unchanged
- **WHEN** a course whose segments hold no special targets is built
- **THEN** its moving obstacles get the same directions as when they were built before this change

### Requirement: Passable courses
Every segment and every built course SHALL leave the rider a way through: a route up the trail, one column wide, that never enters a blocking obstacle or a tile a blocking moving obstacle blocks, moves at most one column sideways at a time and only where both columns are free of obstacles for the configured lane-change rows, and meets jumpable obstacles (including the tiles a jumpable moving obstacle blocks) at least the configured jump gap apart. A segment SHALL pass with every moving obstacle's blocked tiles taken for both directions at once; a built course SHALL pass with the directions it was given. The first and last seam rows of every segment SHALL have no obstacles on the trail, so any two segments can be joined. Targets on the same side SHALL be at least the configured target gap apart, counted from their written rows. The tiles a cart-mounted target can roll over and a rider-carried target can ride through, in their column, SHALL lie inside their segment and hold no other object. All of these distances SHALL come from the rules configuration.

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

#### Scenario: Cart rolls into a spectator
- **WHEN** a segment puts a spectator in a cart target's column within its travel
- **THEN** checking it fails naming the segment, the cart and the spectator

#### Scenario: Carrier rides off the segment
- **WHEN** a segment puts a rider-carried target so near its top that its ride would leave the segment
- **THEN** checking it fails naming the segment and the carrier's position

