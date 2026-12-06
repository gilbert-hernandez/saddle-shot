# simulation Specification

## Purpose
`npm run sim`: a headless bot that rides every day and whole tournaments for many seeds in Node and reports how far runs get and how scores spread, so difficulty can be balanced from numbers.

## Requirements

### Requirement: Simulation command
`npm run sim` SHALL ride, in Node and without a browser, every day's course from a fresh start (full horseshoes), every day's Bonus Range, and whole tournaments with their ranges, each for a number of seeds (100 by default, settable on the command line along with the first seed), using the balancing bot. On a course the bot SHALL ride at that day's configured reference pace (by default Trot on Days 1 and 2 and Canter on Days 3 to 7); in a Bonus Range it SHALL ride at Canter so it can beat the time limit. Seeds SHALL be consecutive from the first seed, so the same arguments always give the same report.

#### Scenario: Default run
- **WHEN** `npm run sim` is run with no arguments
- **THEN** it rides seeds 1 to 100 for each day's course and range and as tournaments and prints a report

#### Scenario: Same arguments, same report
- **WHEN** `npm run sim -- --seeds 20 --start 500` is run twice
- **THEN** both reports are identical

#### Scenario: Reference paces
- **WHEN** the sim rides Day 1 and Day 7
- **THEN** it rides Day 1 at Trot and Day 7 at Canter

### Requirement: Simulation report
For each day ridden from a fresh start the report SHALL give the reference pace, the finish rate, the median time in seconds of the rides that finished, the average crashes, the accuracy (targets hit out of targets on the course) and the score's 10th percentile, median and 90th percentile. For each day's Bonus Range it SHALL give the finish rate (crossing the line in time), the crash rate, the accuracy and the range points' 10th percentile, median and 90th percentile. For whole tournaments it SHALL give how many runs ended on each day, the win rate and the run score's 10th percentile, median and 90th percentile. It SHALL also give the rules version and the seeds used.

#### Scenario: Per-day lines
- **WHEN** the sim finishes
- **THEN** the report has one line for each of Days 1 to 7 with its pace, finish rate, median time, crashes, accuracy and score spread

#### Scenario: No finished rides
- **WHEN** no ride of a day finishes
- **THEN** that day's median time shows as a dash instead of a number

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

### Requirement: Balancing bot
The sim SHALL ride with a balancing bot that plays like a player: it SHALL predict where moving obstacles and targets will be, steer and jump around obstacles, ride at the pace it is given, and SHALL follow the same inputs and rules as a player, so its rides are ordinary runs that replay from their inputs. Its mistakes SHALL come from configured slips (reacting late, jumping late, missing a coming crash, not watching the trail while aiming, letting go of a shot late), drawn from the seed and tick and never from the run's random numbers, and SHALL be calibrated so that on Day 1 at Trot it finishes, crashes and hits targets about as often as a playtester does. The test bot used by the whole-course tests and the stored run records SHALL keep riding exactly as before.

#### Scenario: Mistakes come only from its slips
- **WHEN** the balancing bot rides Day 1 at Trot over 10 seeds with every slip turned off
- **THEN** it finishes every ride without a crash

#### Scenario: Calibrated against a playtest
- **WHEN** the balancing bot rides Day 1 at Trot over the seeds a playtester rode
- **THEN** its finish rate, crashes per ride and share of targets hit are close to the playtester's, and the settings and the playtest they match are written down

#### Scenario: Balancing rides replay
- **WHEN** a ride by the balancing bot is recorded and replayed from its inputs
- **THEN** the replay gives the same final state and score

#### Scenario: Test bot unchanged
- **WHEN** the whole-course tests and the stored run records are checked after this change
- **THEN** the test bot's rides give the same inputs as before for the same rules

### Requirement: Balance check
`npm run sim -- --check` SHALL run the sim and then test the report against configured balance targets, exiting with an error that names every target missed, or successfully when all are met. By default the targets SHALL be:

- Day 1's median time is 60 to 75 seconds, Day 7's is 100 to 120 seconds, and the median time doesn't fall from one day to the next.
- Day 1 finishes 40% to 60% of the time, Day 7 finishes 5% to 20% of the time, and the finish rate doesn't rise from one day to the next.
- Each day's median finished-range points are at most half the median score of that day's course.

The check SHALL NOT be part of `npm run check` or CI, since it rides hundreds of runs.

#### Scenario: All targets met
- **WHEN** every target holds for the report
- **THEN** `npm run sim -- --check` prints the report and exits successfully

#### Scenario: Targets missed
- **WHEN** Day 1 finishes 85% of the time and Day 4's range median is 200 against a Day 4 course median of 150
- **THEN** the command exits with an error naming the Day 1 finish rate and the Day 4 range points, each with its value and its target
