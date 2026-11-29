## MODIFIED Requirements

### Requirement: Pace multiplier
A hit's points SHALL be its ring points plus any dead-center bonus, multiplied by the multiplier for the pace the rider was at when the arrow was released and rounded down, then multiplied by the crowd multiplier at the moment the arrow was released. The pace multipliers SHALL come from the rules configuration and start at ×1 for Trot, ×1.5 for Canter and ×2 for Gallop. Changing pace or crowd level while the arrow is in flight SHALL NOT change its points.

#### Scenario: Gallop doubles
- **WHEN** an arrow fired at Gallop with the crowd at ×1 lands in ring 8
- **THEN** it scores 16

#### Scenario: Canter rounds down
- **WHEN** an arrow fired at Canter with the crowd at ×1 lands in ring 5
- **THEN** it scores 7

#### Scenario: Pace changed in flight
- **WHEN** an arrow is fired at Trot and the rider spurs to Canter before it lands in ring 6
- **THEN** it scores 6

#### Scenario: Crowd multiplies after pace
- **WHEN** an arrow fired at Canter with the crowd at ×3 lands in ring 5
- **THEN** it scores 21

#### Scenario: Crowd changed in flight
- **WHEN** an arrow is fired with the crowd at ×2 and another arrow's hit raises the crowd to ×3 before it lands in ring 9 at Trot
- **THEN** it scores 18

### Requirement: Running score
The run state SHALL hold the run's score, starting at 0, rising by each hit's points and falling by each penalty object hit's cost, never below 0, and the targets hit and missed so far. Arrows that land during a crash or after the run is over SHALL still score and still cost. The same seed and inputs SHALL always give the same score.

#### Scenario: Score starts at zero
- **WHEN** a run is created
- **THEN** its score is 0 and no targets are hit or missed

#### Scenario: Arrow lands during a crash
- **WHEN** an arrow is fired at a target and the rider crashes before it lands
- **THEN** the hit is still reported and scored

#### Scenario: Replay gives the same score
- **WHEN** the same seed and inputs are run twice
- **THEN** both runs end with the same score and the same targets hit and missed

#### Scenario: Score never negative
- **WHEN** the score is 0 and an arrow lands on a penalty object
- **THEN** the score stays 0
