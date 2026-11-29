# Spec Delta

## MODIFIED Requirements

### Requirement: Day table
There SHALL be one day table entry for each of the 7 days, each giving the course length in rows, a weighted pool of segment ids, the most busy segments that may follow one another before a calm one, the object kinds allowed that day and the rival speed (the share of the rider's ground a rival covers, below 1). Every pool SHALL contain at least one calm and two busy segments and name only existing segments, and every segment in a day's pool SHALL use only that day's allowed kinds. Later days SHALL be at least as long as earlier ones. By default pennants SHALL be allowed from Day 2, swinging targets from Day 3, cart-mounted targets from Day 4 and rider-carried targets from Day 5, and each day that allows a special target SHALL have at least one segment using it in its pool. By default the rival speed SHALL be ½ on Day 4, ⅗ on Days 5 and 6 and ⅔ on Day 7.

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

## ADDED Requirements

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
