# Spec Delta

## ADDED Requirements

### Requirement: Course finish
A course SHALL end at a finish line at its last row. On the first tick the rider's distance reaches the finish line, the state SHALL record that the run is finished and a `finished` event SHALL be emitted. Once finished, further ticks SHALL ignore input: the world SHALL NOT scroll, the rider SHALL NOT steer, change pace, jump, crash or collect pickups, and no draw SHALL start. Arrows already in flight SHALL keep flying, land and score. A run that is over SHALL never become finished, and a finished run SHALL never become over.

#### Scenario: Crossing the finish line
- **WHEN** a run on a course with no obstacles is stepped with no input until its distance reaches the course's last row
- **THEN** that tick's events contain exactly one `finished`, the state records the run as finished, and no later tick emits another

#### Scenario: Frozen after the finish
- **WHEN** a finished run is stepped 600 more times with any input
- **THEN** the distance, rider position, pace, horseshoes, quiver and pickups never change

#### Scenario: Arrow lands after the finish
- **WHEN** an arrow is fired at a target a few ticks before the finish and lands after it
- **THEN** the hit is reported and scored after the `finished` event

#### Scenario: Same result every time
- **WHEN** the same seed and inputs ride a course to its finish twice
- **THEN** both runs finish on the same tick with the same score and fingerprint

## MODIFIED Requirements

### Requirement: Engine events
Each tick SHALL report what happened as a list of events, separate from the state: `paceChanged` with the old and new pace, `jumped` when the rider leaves the ground, `landed` when it touches down, `enteredMud` when it rides onto mud, `crashed` with the obstacle kind and horseshoes left, `respawned` when it restarts after a crash, `outOfHorseshoes` when the last horseshoe is lost, `finished` when the rider reaches the finish line, `drawStarted` with the side, `fired` with the side, range and arrows left, `drawCancelled` with the side, `dryDraw` with the side, `arrowLanded` with where it landed and whether that is off the playfield, `pickedUp` with the kind and arrows now in the quiver, `targetHit` with the target, ring, dead-center flag, points, landing spot and offset from the target's center, and `targetMissed` with the target. Each event SHALL carry the tick it happened on. A `targetHit` SHALL follow the `arrowLanded` of the arrow that made it, in the same tick.

#### Scenario: Pace event
- **WHEN** spur is pressed at Trot
- **THEN** that tick's events contain exactly one `paceChanged` from Trot to Canter

#### Scenario: Crash event
- **WHEN** the rider rides into a barrel
- **THEN** that tick's events contain exactly one `crashed` naming the barrel

#### Scenario: Fire event
- **WHEN** a draw is released after the minimum draw
- **THEN** that tick's events contain exactly one `fired` with the side and the arrows left

#### Scenario: Hit event
- **WHEN** an arrow lands on a target
- **THEN** that tick's events contain its `arrowLanded` followed by exactly one `targetHit` for it

#### Scenario: Finish event
- **WHEN** the rider's distance reaches the finish line
- **THEN** that tick's events contain exactly one `finished`

#### Scenario: Quiet tick
- **WHEN** a tick has no pace change, take-off, landing, mud, crash, respawn, finish, draw, shot, arrow landing, pickup, target hit or target miss
- **THEN** its event list is empty
