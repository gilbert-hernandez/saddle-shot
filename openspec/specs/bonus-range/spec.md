# bonus-range Specification

## Purpose
The Bonus Range: a short, timed gauntlet of targets and jumps ridden after each finished course. It covers how a range is built, what ends it, how it scores and the finishing bonus.

## Requirements

### Requirement: Range after every finished course
Every day whose course is finished SHALL be followed by that day's Bonus Range, Day 7 included. A day that ends with the run lost SHALL have no range.

#### Scenario: Range after Day 3
- **WHEN** the rider finishes Day 3's course
- **THEN** Day 3's Bonus Range is ridden before Day 4

#### Scenario: No range after a loss
- **WHEN** the rider loses the last horseshoe on Day 2
- **THEN** no Bonus Range is ridden and the run ends

### Requirement: Range course
A range SHALL be a short course stitched from its own weighted pool of range segments, given by a range table: the range length in rows, the pool, the most busy segments that may follow one another before a calm one, and the object kinds a range may use. By default range segments SHALL use only hay bales, fences, arrow bundles, large and small targets and pennants: no moving obstacles, no moving targets and no penalty objects. Range segments SHALL be written in the same format as course segments and SHALL pass the same segment checks. Each day's range SHALL be built from the run seed and the day, mixed differently from the day's course, so the same run seed and day always give the same range, and building a range SHALL never change any day's course.

#### Scenario: Same seed, same range
- **WHEN** Day 2's range is built twice for run seed 42
- **THEN** both are identical

#### Scenario: Days differ
- **WHEN** Day 1's and Day 2's ranges are built for one run seed, for 200 seeds
- **THEN** at least one seed gives two different ranges

#### Scenario: Range pool only
- **WHEN** any range is built
- **THEN** every segment in it comes from the range pool, and every object kind in it is a range kind

#### Scenario: Packed with targets
- **WHEN** every day's range is built for 200 seeds
- **THEN** each has more targets per 100 rows than any day's course for the same seed

### Requirement: Range start
A range SHALL start at Trot, at its first row, with a full quiver, an empty crowd meter, no Royal Volley ready and a range score of 0. The run's horseshoes SHALL be shown but SHALL NOT change during a range.

#### Scenario: Fresh start
- **WHEN** a course ends with 4 arrows left and the crowd at ×3
- **THEN** its range starts with a full quiver, the crowd at ×1, at Trot and with a range score of 0

### Requirement: Time limit
A range SHALL have a configured time limit in ticks (18 seconds by default), set so that a rider at Trot the whole way cannot reach the finish line in time and a rider at Canter the whole way can. When the limit is reached before the finish line, the range SHALL end not finished, a `timeUp` event SHALL be emitted, and further ticks SHALL ignore input as after a course's finish. Arrows already in flight SHALL keep flying, land and score.

#### Scenario: Trot is too slow
- **WHEN** a range with no obstacles in the rider's lane is ridden at Trot with no other input
- **THEN** time runs out before the finish line, with exactly one `timeUp` event

#### Scenario: Canter makes it
- **WHEN** a range with no obstacles in the rider's lane is ridden at Canter from the first tick
- **THEN** the rider crosses the finish line before time runs out

#### Scenario: Arrow lands after time is up
- **WHEN** an arrow fired at a target is still in flight when time runs out
- **THEN** it lands and scores

### Requirement: Crash ends the range
A crash in a range SHALL end the range at once, not finished, and SHALL NOT take a horseshoe. The `crashed` event SHALL report the horseshoes unchanged. The crash SHALL play out, arrows in flight SHALL land and score, and the rider SHALL NOT respawn.

#### Scenario: Crash with one horseshoe
- **WHEN** a run holding 1 horseshoe crashes into a hay bale on the ground in its range
- **THEN** the range ends, the run still holds 1 horseshoe and the run is not lost

#### Scenario: No respawn
- **WHEN** a range has ended on a crash
- **THEN** further ticks never move the rider or scroll the world

### Requirement: Range scoring
Hits in a range SHALL score exactly as on a course: ring points times the kind's value, plus the dead-center bonus, times the pace multiplier, times the crowd multiplier, with the crowd meter and Royal Volley working as on a course. The range score SHALL be the sum of its hits.

#### Scenario: Same points as a course
- **WHEN** an arrow fired at Canter with the crowd at ×2 lands in ring 7 of a large target in a range
- **THEN** it scores the same as the same shot on a course

### Requirement: Finishing bonus
Crossing the range's finish line before time runs out SHALL give a configured finishing bonus (200 points by default). A range that ended on a crash or on time running out SHALL give no bonus. The range's points SHALL be its score plus any finishing bonus.

#### Scenario: Finished
- **WHEN** the rider crosses the range's finish line with a range score of 85
- **THEN** the range's points are 285

#### Scenario: Time ran out
- **WHEN** time runs out with a range score of 85
- **THEN** the range's points are 85

#### Scenario: Crashed
- **WHEN** a range ends on a crash with a range score of 40
- **THEN** the range's points are 40
