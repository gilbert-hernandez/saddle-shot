## MODIFIED Requirements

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
