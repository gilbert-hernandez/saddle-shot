# course-builder Specification

## Purpose
Defines how each tournament day's course is built: hand-made segments written as ASCII, a day table that sets each day's pool and difficulty, seeded stitching that gives the same course for the same day and seed, and the rules every segment and course must meet so a rider can always get through.

## Requirements

### Requirement: Segment format
A segment SHALL be data only: an id, a tier from 0 to 4 (0 = calm) and a list of rows. Each row SHALL be a string of exactly 11 characters, one per 32 px tile column, and the rows SHALL be listed top to bottom as they appear on screen, so the last row is the one the rider reaches first. Each character SHALL be either empty (`.`) or a symbol from the legend. A calm segment SHALL hold no obstacles. Segment ids SHALL be unique.

#### Scenario: Readable segment
- **WHEN** a segment's rows are printed one per line
- **THEN** they show the segment as it will look on screen, with the rider entering from the bottom

#### Scenario: Wrong row width
- **WHEN** a segment has a row that isn't 11 characters long
- **THEN** checking it fails with an error naming the segment and the row

#### Scenario: Unknown symbol
- **WHEN** a segment contains a character that isn't `.` or in the legend
- **THEN** checking it fails with an error naming the segment, the row and the character

#### Scenario: Duplicate id
- **WHEN** two segments share an id
- **THEN** the segment tests fail naming the id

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
There SHALL be one day table entry for each of the 7 days, each giving the course length in rows, a weighted pool of segment ids, the most busy segments that may follow one another before a calm one, the object kinds allowed that day and the rival speed (the share of the rider's ground a rival covers, below 1). Every pool SHALL contain at least one calm and two busy segments and name only existing segments, and every segment in a day's pool SHALL use only that day's allowed kinds. No day's pool SHALL name a range segment, and the range pool SHALL name only range segments. Later days SHALL be at least as long as earlier ones. By default pennants SHALL be allowed from Day 2, swinging targets from Day 3, cart-mounted targets from Day 4 and rider-carried targets from Day 5, and each day that allows a special target SHALL have at least one segment using it in its pool. By default the rival speed SHALL be ½ on Day 4, ⅗ on Days 5 and 6 and ⅔ on Day 7.

#### Scenario: Seven days
- **WHEN** the day table is loaded
- **THEN** it has entries for Day 1 to Day 7 and no others

#### Scenario: Disallowed kind
- **WHEN** a day's pool includes a segment with a kind that day doesn't allow
- **THEN** the day table tests fail naming the day, the segment and the kind

#### Scenario: Special targets by day
- **WHEN** the day table is loaded
- **THEN** Day 1 allows no special target, Days 1-4 don't allow rider-carried targets, and every day from 5 to 7 has a segment with a rider-carried target in its pool

#### Scenario: Rival speed below the rider's
- **WHEN** the day table is loaded
- **THEN** every day's rival speed is above 0 and below 1

#### Scenario: Range segment in a day pool
- **WHEN** a day's pool names a range segment
- **THEN** the day table tests fail naming the day and the segment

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

### Requirement: Course shape
Every course SHALL start and end with a calm segment. Between them, segments SHALL be drawn from the day's pool by weight, the same segment SHALL NOT appear twice in a row, and a calm segment SHALL be placed whenever the day's limit of busy segments in a row is reached. Segments SHALL be added until the course reaches at least the day's length; if the last one added isn't calm, a closing calm segment SHALL follow.

#### Scenario: Calm ends
- **WHEN** any course is built
- **THEN** its first and last segments are calm

#### Scenario: Breathers
- **WHEN** a day allows at most 3 busy segments in a row
- **THEN** no course for that day has 4 busy segments in a row

#### Scenario: Length
- **WHEN** any course is built
- **THEN** its length is at least the day's length and less than the day's length plus the two longest segments in its pool

### Requirement: Passable courses
Every segment and every built course and range SHALL leave the rider a way through: a route up the trail, one column wide, that never enters a blocking obstacle or a tile a blocking moving obstacle blocks, moves at most one column sideways at a time and only where both columns are free of obstacles for the configured lane-change rows, and meets jumpable obstacles (including the tiles a jumpable moving obstacle blocks) at least the configured jump gap apart. A segment SHALL pass with every moving obstacle's blocked tiles taken for both directions at once; a built course SHALL pass with the directions it was given. The first and last seam rows of every segment SHALL have no obstacles on the trail, so any two segments can be joined. Targets on the same side SHALL be at least the configured target gap apart, counted from their written rows. The tiles a cart-mounted target can roll over and a rider-carried target can ride through, in their column, SHALL lie inside their segment and hold no other object. All of these distances SHALL come from the rules configuration.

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

#### Scenario: All built ranges pass
- **WHEN** every day's Bonus Range is built for 200 seeds
- **THEN** every range passes the same checks as a single segment

#### Scenario: Cart rolls into a spectator
- **WHEN** a segment puts a spectator in a cart target's column within its travel
- **THEN** checking it fails naming the segment, the cart and the spectator

#### Scenario: Carrier rides off the segment
- **WHEN** a segment puts a rider-carried target so near its top that its ride would leave the segment
- **THEN** checking it fails naming the segment and the carrier's position

### Requirement: ASCII view of a course
A built course SHALL be printable as ASCII in the segment format, top to bottom, so tests can compare against readable fixtures and a developer can inspect any course from the terminal with `npm run course -- <day> <seed>`.

#### Scenario: Round trip
- **WHEN** a one-segment course is printed
- **THEN** the output equals that segment's rows

#### Scenario: Terminal view
- **WHEN** `npm run course -- 3 12345` is run
- **THEN** the terminal shows Day 3's course for seed 12345 as ASCII, with the segment ids beside their rows

### Requirement: Recorded course fingerprints
The tests SHALL record a fingerprint of each day's course and each day's Bonus Range for one fixed seed. Any change to segments, the legend, the day table, the range table or the building rules that changes a course or a range SHALL fail that test until the recorded values are updated on purpose.

#### Scenario: Segment edited
- **WHEN** a segment in Day 1's pool is changed
- **THEN** the course fingerprint test fails until its recorded value is updated

#### Scenario: Range segment edited
- **WHEN** a segment in the range pool is changed
- **THEN** the range fingerprint test fails until its recorded values are updated, and no day course fingerprint changes

### Requirement: Difficulty ramp
Over the courses built for 200 seeds, each day SHALL on average be longer than the day before and have at least as many obstacles per 100 rows, at least as many moving targets per course and at least as many penalty objects per course, and its rival speed SHALL be at least the day before's.

#### Scenario: Ramp holds
- **WHEN** every day's course is built for seeds 1 to 200
- **THEN** each of these averages rises or stays the same from Day 1 to Day 7, with length strictly rising

#### Scenario: Ramp broken
- **WHEN** a change makes Day 6's courses have fewer penalty objects on average than Day 5's
- **THEN** the ramp test fails naming Day 6 and penalty objects

### Requirement: Rivals carry their speed
When a course is built, each rival rider SHALL be given its day's rival speed. A course without rivals SHALL be built exactly as before. The passability checks SHALL take the tiles a rival blocks at the speed it was given; a single segment, which belongs to no day, SHALL be checked at every rival speed in the day table.

#### Scenario: Speed stamped
- **WHEN** Day 7's course is built for any seed
- **THEN** every rival on it has a speed of ⅔

#### Scenario: Checker matches the engine at every speed
- **WHEN** the real engine rides straight down each trail lane past a rival, in each direction, at each rival speed in the day table
- **THEN** it crashes only in tiles the checker blocks for that speed, and never in a lane the checker leaves open

### Requirement: Day scenery
Each day table entry SHALL name a scenery for its verges: lists, castle or village. Scenery SHALL only change how the course is drawn: courses built from the same seed, their fingerprints, scores and run records SHALL be the same whatever the scenery. By default Days 1 and 2 SHALL use the lists, Days 3 and 4 the village and Days 5 to 7 the castle.

#### Scenario: Every day has a scenery
- **WHEN** the day table is loaded
- **THEN** every day names one of lists, castle or village

#### Scenario: Unknown scenery
- **WHEN** a day names a scenery that isn't lists, castle or village
- **THEN** the day table tests fail naming the day and the scenery

#### Scenario: Scenery doesn't change the course
- **WHEN** Day 3's scenery is changed and its course is built again from the same seed
- **THEN** the course fingerprint is unchanged
