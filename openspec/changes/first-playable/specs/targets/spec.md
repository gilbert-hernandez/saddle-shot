# Spec Delta

## MODIFIED Requirements

### Requirement: Missed targets
A target with no hits SHALL be reported as missed, exactly once, on the first tick the rider's distance passes the configured number of rows beyond the target's center. A target that has been hit SHALL never be reported as missed. The miss distance SHALL be large enough, given the configured ranges, speeds, wobble, radii and respawn distance, that no arrow can hit a target after it is reported missed, including arrows already in flight and shots taken after a crash puts the rider back. Misses SHALL be checked only while the rider moves: not during a crash and not after the run is over. Once a run is finished and no arrows are left in flight, every target on the course that is neither hit nor reported missed SHALL be reported missed on that tick, in course order, so that every target of a finished course ends up hit or missed.

#### Scenario: Passed unhit
- **WHEN** the rider rides past a target without hitting it
- **THEN** one miss is reported for it when the rider is the miss distance beyond its center

#### Scenario: Hit targets are not missed
- **WHEN** a target is hit once and the rider rides on past it
- **THEN** no miss is reported for it

#### Scenario: Reported once across a crash
- **WHEN** a target is reported missed, the rider crashes and respawns behind the miss line, and rides past it again
- **THEN** no second miss is reported for it

#### Scenario: Out of reach once missed
- **WHEN** the rules configuration is checked
- **THEN** the miss distance exceeds both the farthest a shot can land behind its target center after a respawn and the farthest the rider can travel while an arrow that hits that target is still in flight

#### Scenario: Targets near the finish
- **WHEN** a course is finished while some targets in its last segment are neither hit nor past their miss distance, and no arrow is in flight
- **THEN** each of them is reported missed once on the finish tick, and every target on the course is now hit or missed

#### Scenario: Arrow in flight at the finish
- **WHEN** a course is finished while an arrow that will hit a target in the last segment is still in flight
- **THEN** that target is hit, not missed, and the remaining unhit targets are reported missed on the tick the arrow lands
