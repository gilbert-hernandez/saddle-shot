# simulation Specification

## Purpose
`npm run sim`: a headless bot that rides every day and whole tournaments for many seeds in Node and reports how far runs get and how scores spread, so difficulty can be balanced from numbers.

## Requirements

### Requirement: Simulation command
`npm run sim` SHALL ride, in Node and without a browser, every day's course from a fresh start (full horseshoes), every day's Bonus Range, and whole tournaments with their ranges, each for a number of seeds (100 by default, settable on the command line along with the first seed), using the same bot as the whole-course tests. In a Bonus Range the bot SHALL ride at Canter so it can beat the time limit. Seeds SHALL be consecutive from the first seed, so the same arguments always give the same report.

#### Scenario: Default run
- **WHEN** `npm run sim` is run with no arguments
- **THEN** it rides seeds 1 to 100 for each day's course and range and as tournaments and prints a report

#### Scenario: Same arguments, same report
- **WHEN** `npm run sim -- --seeds 20 --start 500` is run twice
- **THEN** both reports are identical

### Requirement: Simulation report
For each day ridden from a fresh start the report SHALL give the finish rate, the average crashes, the accuracy (targets hit out of targets on the course) and the score's 10th percentile, median and 90th percentile. For each day's Bonus Range it SHALL give the finish rate (crossing the line in time), the crash rate, the accuracy and the range points' 10th percentile, median and 90th percentile. For whole tournaments it SHALL give how many runs ended on each day, the win rate and the run score's 10th percentile, median and 90th percentile. It SHALL also give the rules version and the seeds used.

#### Scenario: Per-day lines
- **WHEN** the sim finishes
- **THEN** the report has one line for each of Days 1 to 7 with its finish rate, crashes, accuracy and score spread

#### Scenario: Per-range lines
- **WHEN** the sim finishes
- **THEN** the report has one line for each day's Bonus Range with its finish rate, crash rate, accuracy and points spread

#### Scenario: Tournament summary
- **WHEN** the sim finishes
- **THEN** the report shows the win rate, how many runs ended on each day, and the run score spread, with range points included in the run scores

### Requirement: Simulation fails loudly
The command SHALL exit with an error, naming the day, whether it was a course or a range, and the seed, if any ride throws or doesn't end within a tick limit far above any real course.

#### Scenario: Run never ends
- **WHEN** a change leaves a course that the bot can ride forever without finishing or losing
- **THEN** `npm run sim` exits with an error naming the day and seed

#### Scenario: Range never ends
- **WHEN** a change stops a range from ending on time running out
- **THEN** `npm run sim` exits with an error naming the day, the range and the seed
