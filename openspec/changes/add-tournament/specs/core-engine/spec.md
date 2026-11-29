# Spec Delta

## MODIFIED Requirements

### Requirement: Runs on a course
A run SHALL be created for a seed and a day (1 to 7, Day 1 if none is given), and its state SHALL record both. The run SHALL use the course built for that day and seed, and SHALL NOT copy the course into its state. An invalid day SHALL be rejected with an error naming it. A run MAY be created with a number of horseshoes, from 1 to the configured cap; without one it SHALL start with the configured starting number. An invalid number of horseshoes SHALL be rejected with an error naming it. The run's random draws SHALL start from the seed mixed with the day, so that Day 1 starts from the seed itself and every day of one seed draws differently.

#### Scenario: Day recorded
- **WHEN** a run is created for seed 12345 and Day 3
- **THEN** its state records seed 12345 and Day 3, and the obstacles it collides with are the ones on Day 3's course for that seed

#### Scenario: Invalid day
- **WHEN** a run is created for day 0 or day 8
- **THEN** creating it throws an error naming the day

#### Scenario: Carried horseshoes
- **WHEN** a run is created for Day 4 with 2 horseshoes
- **THEN** it starts with 2 horseshoes, and its second crash ends it

#### Scenario: Invalid horseshoes
- **WHEN** a run is created with 0 horseshoes or more than the cap
- **THEN** creating it throws an error naming the number

#### Scenario: Day 1 unchanged
- **WHEN** a run is created for a seed and Day 1, with or without horseshoes given at the starting number
- **THEN** its state is identical to the one created for that seed and Day 1 before this change
