## MODIFIED Requirements

### Requirement: Rules version
The engine SHALL expose a rules version, an integer that starts at 1 and rises with any change that affects scores, ride stats, outcomes or bot behavior. Each run state SHALL record the rules version it was created with. Scores, high scores and run records SHALL be compared only within one rules version (high scores through a score mode named after it), and a stored-record guard SHALL fail when a stored run's results change while the rules version stays the same.

#### Scenario: New run
- **WHEN** a run is created
- **THEN** its state carries the current rules version

#### Scenario: Compared within one version
- **WHEN** a run under rules version 6 ends and the only saved best is from rules version 5
- **THEN** the run is not compared with that best, because its high score is kept in another mode

#### Scenario: Scoring change without a bump
- **WHEN** a change alters how many points a ring scores and the rules version is not raised
- **THEN** the stored-record guard fails and asks for the rules version to be raised
