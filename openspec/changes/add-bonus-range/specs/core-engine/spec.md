# Spec Delta

## ADDED Requirements

### Requirement: Course and range runs
A run state SHALL record whether it is a course or a Bonus Range. A course run SHALL behave exactly as before this change: the same states, events and fingerprints for the same seed, day and inputs. A range run SHALL ride that day's range course and follow the Bonus Range rules (time limit, crash ends it with no horseshoe lost, finishing bonus). Its random draws SHALL start from the run seed mixed with the day and the run kind, so a range never draws what that day's course draws. The `timeUp` event SHALL be emitted only by a range.

#### Scenario: Course runs unchanged
- **WHEN** a recorded Day 1 course run is replayed with the same seed and inputs
- **THEN** it ends with the same fingerprint as before this change

#### Scenario: Range is deterministic
- **WHEN** the same range is ridden twice with the same seed, day and inputs
- **THEN** both runs end on the same tick with the same score and fingerprint

#### Scenario: Range state
- **WHEN** a range run is created
- **THEN** its state records that it is a range, along with the run seed, the day and the horseshoes it was given
