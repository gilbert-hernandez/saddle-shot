# tournament Specification

## Purpose
The 7-day tournament that makes up one run: the run seed, what carries from one day to the next, the clean-course horseshoe, and how a run is won or lost.

## Requirements

### Requirement: Seven-day run
A run SHALL be a tournament of 7 days ridden in order, starting at Day 1. Each day SHALL be its course followed, when the course is finished, by that day's Bonus Range. The end of a day's Bonus Range SHALL move the run on to the next day, however the range ended. The end of Day 7's Bonus Range SHALL win the run. Losing the last horseshoe on any day's course SHALL end the run as lost. A Bonus Range SHALL never lose the run. A run that is won or lost SHALL NOT continue, and there SHALL be no way to continue it.

#### Scenario: Next day
- **WHEN** the rider finishes Day 3's course with horseshoes left and then Day 3's Bonus Range ends
- **THEN** the run's next day is Day 4

#### Scenario: Range between days
- **WHEN** the rider finishes Day 3's course
- **THEN** the run is not yet on Day 4 and its next step is Day 3's Bonus Range

#### Scenario: Win
- **WHEN** the rider finishes Day 7's course and Day 7's Bonus Range then ends
- **THEN** the run is won and has no next day

#### Scenario: Not won before the last range
- **WHEN** the rider finishes Day 7's course
- **THEN** the run is not yet won

#### Scenario: Crash in the last range
- **WHEN** the rider crashes in Day 7's Bonus Range
- **THEN** the run is won

#### Scenario: Loss
- **WHEN** the rider loses the last horseshoe on Day 2's course
- **THEN** the run is lost on Day 2 and has no next day

### Requirement: Carried between days
Horseshoes and the run score SHALL carry from one day to the next. Each day SHALL start with the horseshoes the run has after the previous day, at Trot, with a full quiver, an empty crowd meter, no Royal Volley ready and a day score of 0. The run score SHALL be the sum of the scores of the days ridden plus the points of every Bonus Range ridden, and penalties on one day SHALL never take away points scored on an earlier day or in an earlier range.

#### Scenario: Horseshoes carry
- **WHEN** the rider finishes Day 1 after one crash
- **THEN** Day 2 starts with 2 horseshoes

#### Scenario: Score carries
- **WHEN** Day 1 ends with a score of 140, its Bonus Range gives 85 points and the rider scores 60 on Day 2
- **THEN** the run score during Day 2 reaches 285

#### Scenario: Fresh quiver and crowd
- **WHEN** Day 1's Bonus Range ends with 3 arrows in the quiver and the crowd at ×3
- **THEN** Day 2 starts with a full quiver and the crowd at ×1

#### Scenario: Penalty on a new day
- **WHEN** a run with a run score of 140 after Day 1 and its range hits a spectator before scoring on Day 2
- **THEN** the run score stays 140

### Requirement: Clean-course horseshoe
Finishing a day's course without a crash on that day SHALL give the run one extra horseshoe, up to a configured cap (5 by default). A day that ends with the run lost SHALL give nothing.

#### Scenario: Clean course
- **WHEN** the rider finishes Day 1 with no crash
- **THEN** Day 2 starts with 4 horseshoes

#### Scenario: At the cap
- **WHEN** the rider finishes a day with no crash while holding 5 horseshoes
- **THEN** the next day starts with 5 horseshoes

#### Scenario: One crash
- **WHEN** the rider finishes a day after one crash
- **THEN** no horseshoe is given

### Requirement: Run seed
A run SHALL have one run seed, an unsigned 32-bit integer, that decides every day's course, every day's Bonus Range and all of their random draws. Day 1's course of a run SHALL be the same course and the same random draws as a single run of Day 1 on that seed. The same run seed and the same inputs on each course and range SHALL give the same tournament: the same courses, ranges, day scores, range points, horseshoes and result.

#### Scenario: Whole tournament replays
- **WHEN** a tournament is ridden twice with the same run seed and the same inputs on each course and range
- **THEN** both give the same day scores, range points, horseshoes after each day, run score and result

#### Scenario: Days differ
- **WHEN** Day 2 and Day 3 of a run are built
- **THEN** they are each that day's course for the run seed

### Requirement: Tournament state is data
The tournament SHALL be plain data that can be copied and compared: the rules version, the run seed, the current day, whether the current day is at its course or its Bonus Range, the horseshoes, the run score, whether the run is recordable, a record of each day ridden (its score, whether it was finished, whether it was clean, the horseshoes the clean course gave, horseshoes after it, the course's recorded inputs and ride stats when they were given and, once ridden, its Bonus Range: the range score, whether it was finished, the finishing bonus, the range's points, and its recorded inputs and ride stats when they were given) and the result (none yet, won or lost). A new tournament SHALL be recordable. Ending a day's course or its Bonus Range without its recorded inputs and stats SHALL make the tournament not recordable for the rest of the run. Ending a day's course or its Bonus Range SHALL produce a new tournament and SHALL NOT change the one it was given.

#### Scenario: Record of days
- **WHEN** a run is won
- **THEN** its tournament records 7 days, each with a Bonus Range, whose day scores and range points add up to the run score

#### Scenario: Range kept apart
- **WHEN** Day 1 ends with a score of 140 and its range gives 85 points
- **THEN** Day 1's record has a day score of 140 and range points of 85, and the run score is 225

#### Scenario: No changes in place
- **WHEN** a day's course or Bonus Range is ended on a tournament
- **THEN** the tournament passed in is unchanged

#### Scenario: Inputs kept
- **WHEN** Day 1's course is ended with its recorded inputs and stats
- **THEN** Day 1's record holds those inputs and stats, and the tournament is still recordable

#### Scenario: Ended without inputs
- **WHEN** Day 2's course is ended without recorded inputs
- **THEN** the tournament is not recordable, and stays not recordable after Day 2's range and later days
