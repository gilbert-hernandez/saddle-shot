# tournament Specification

## Purpose
The 7-day tournament that makes up one run: the run seed, what carries from one day to the next, the clean-course horseshoe, and how a run is won or lost.

## Requirements

### Requirement: Seven-day run
A run SHALL be a tournament of 7 days ridden in order, starting at Day 1. Finishing a day's course SHALL move the run on to the next day. Finishing Day 7's course SHALL win the run. Losing the last horseshoe on any day SHALL end the run as lost. A run that is won or lost SHALL NOT continue, and there SHALL be no way to continue it.

#### Scenario: Next day
- **WHEN** the rider finishes Day 3's course with horseshoes left
- **THEN** the run's next day is Day 4

#### Scenario: Win
- **WHEN** the rider finishes Day 7's course
- **THEN** the run is won and has no next day

#### Scenario: Loss
- **WHEN** the rider loses the last horseshoe on Day 2
- **THEN** the run is lost on Day 2 and has no next day

### Requirement: Carried between days
Horseshoes and the run score SHALL carry from one day to the next. Each day SHALL start with the horseshoes the run has after the previous day, at Trot, with a full quiver, an empty crowd meter, no Royal Volley ready and a day score of 0. The run score SHALL be the sum of the scores of the days ridden, and penalties on one day SHALL never take away points scored on an earlier day.

#### Scenario: Horseshoes carry
- **WHEN** the rider finishes Day 1 after one crash
- **THEN** Day 2 starts with 2 horseshoes

#### Scenario: Score carries
- **WHEN** Day 1 ends with a score of 140 and the rider scores 60 on Day 2
- **THEN** the run score during Day 2 reaches 200

#### Scenario: Fresh quiver and crowd
- **WHEN** Day 1 ends with 3 arrows in the quiver and the crowd at ×3
- **THEN** Day 2 starts with a full quiver and the crowd at ×1

#### Scenario: Penalty on a new day
- **WHEN** a run with a score of 140 after Day 1 hits a spectator before scoring on Day 2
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
A run SHALL have one run seed, an unsigned 32-bit integer, that decides every day's course and every day's random draws. Day 1 of a run SHALL be the same course and the same random draws as a single run of Day 1 on that seed. The same run seed and the same inputs on each day SHALL give the same tournament: the same courses, day scores, horseshoes and result.

#### Scenario: Whole tournament replays
- **WHEN** a tournament is ridden twice with the same run seed and the same inputs on each day
- **THEN** both give the same day scores, horseshoes after each day, run score and result

#### Scenario: Days differ
- **WHEN** Day 2 and Day 3 of a run are built
- **THEN** they are each that day's course for the run seed

### Requirement: Tournament state is data
The tournament SHALL be plain data that can be copied and compared: the rules version, the run seed, the current day, the horseshoes, the run score, a record of each day ridden (its score, whether it was finished, whether it was clean, the horseshoes the clean course gave, horseshoes after it) and the result (none yet, won or lost). Ending a day SHALL produce a new tournament and SHALL NOT change the one it was given.

#### Scenario: Record of days
- **WHEN** a run is won
- **THEN** its tournament records 7 days whose scores add up to the run score

#### Scenario: No changes in place
- **WHEN** a day is ended on a tournament
- **THEN** the tournament passed in is unchanged
