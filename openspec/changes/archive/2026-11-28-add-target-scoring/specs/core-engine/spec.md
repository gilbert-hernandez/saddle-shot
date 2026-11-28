# Spec Delta

## MODIFIED Requirements

### Requirement: Engine events
Each tick SHALL report what happened as a list of events, separate from the state: `paceChanged` with the old and new pace, `jumped` when the rider leaves the ground, `landed` when it touches down, `enteredMud` when it rides onto mud, `crashed` with the obstacle kind and horseshoes left, `respawned` when it restarts after a crash, `outOfHorseshoes` when the last horseshoe is lost, `drawStarted` with the side, `fired` with the side, range and arrows left, `drawCancelled` with the side, `dryDraw` with the side, `arrowLanded` with where it landed and whether that is off the playfield, `pickedUp` with the kind and arrows now in the quiver, `targetHit` with the target, ring, dead-center flag, points, landing spot and offset from the target's center, and `targetMissed` with the target. Each event SHALL carry the tick it happened on. A `targetHit` SHALL follow the `arrowLanded` of the arrow that made it, in the same tick.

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

#### Scenario: Quiet tick
- **WHEN** a tick has no pace change, take-off, landing, mud, crash, respawn, draw, shot, arrow landing, pickup, target hit or target miss
- **THEN** its event list is empty
