# Spec Delta

## MODIFIED Requirements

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

### Requirement: Recorded course fingerprints
The tests SHALL record a fingerprint of each day's course and each day's Bonus Range for one fixed seed. Any change to segments, the legend, the day table, the range table or the building rules that changes a course or a range SHALL fail that test until the recorded values are updated on purpose.

#### Scenario: Segment edited
- **WHEN** a segment in Day 1's pool is changed
- **THEN** the course fingerprint test fails until its recorded value is updated

#### Scenario: Range segment edited
- **WHEN** a segment in the range pool is changed
- **THEN** the range fingerprint test fails until its recorded values are updated, and no day course fingerprint changes
