# Spec Delta

## ADDED Requirements

### Requirement: Aim prediction
For a draw in progress, the engine SHALL be able to report where a release with the rider's current position, forward speed and draw strength would land before any wobble, and the current wobble amount. The predicted spot SHALL equal the landing spot of an arrow released with those values and no wobble, in whole sub-pixels. Reporting it SHALL NOT change the run state or use any random numbers. With no draw in progress there SHALL be no prediction.

#### Scenario: Prediction matches a clean release
- **WHEN** a draw at or before full draw is in progress and the prediction is read for the rider's position, speed and draw on the release tick
- **THEN** the arrow fired on that tick lands exactly at the predicted spot

#### Scenario: Prediction leaves the run alone
- **WHEN** the same run is played twice, once reading the prediction every tick and once never reading it
- **THEN** both runs end with the same state fingerprint

#### Scenario: Wobble reported
- **WHEN** a draw is held past full draw
- **THEN** the prediction reports a wobble amount equal to the bow's wobble for that draw, and every possible landing is within that amount of the predicted spot, sideways and forward

#### Scenario: Idle bow
- **WHEN** no draw is in progress
- **THEN** there is no prediction
