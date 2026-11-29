## MODIFIED Requirements

### Requirement: Engine events
Each tick SHALL report what happened as a list of events, separate from the state: `paceChanged` with the old and new pace, `jumped` when the rider leaves the ground, `landed` when it touches down, `enteredMud` when it rides onto mud, `crashed` with the obstacle kind and horseshoes left, `respawned` when it restarts after a crash, `outOfHorseshoes` when the last horseshoe is lost, `finished` when the rider reaches the finish line, `drawStarted` with the side, `fired` with the side, range, arrows left and whether it was a Royal Volley, `drawCancelled` with the side, `dryDraw` with the side, `arrowLanded` with where it landed and whether that is off the playfield, `pickedUp` with the kind and arrows now in the quiver, `targetHit` with the target, ring, dead-center flag, crowd multiplier, points, landing spot and offset from the target's center, `targetMissed` with the target, `penaltyHit` with the penalty object's kind and tile, the points lost and the landing spot, `crowdChanged` with the old and new meter, the new multiplier and the reason (hit, miss, crash, penalty or volley), and `volleyReady` when a Royal Volley is called. Each event SHALL carry the tick it happened on. A `targetHit` or `penaltyHit` SHALL follow the `arrowLanded` of the arrow that made it, in the same tick, and any `crowdChanged` it causes SHALL follow it.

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

#### Scenario: Crowd events
- **WHEN** an inner-ring hit raises the meter from one below full to full
- **THEN** that tick's events contain the `targetHit`, then a `crowdChanged` with reason hit, then one `volleyReady`

#### Scenario: Penalty event
- **WHEN** an arrow lands on a herald
- **THEN** that tick's events contain its `arrowLanded` followed by exactly one `penaltyHit` naming the herald

#### Scenario: Quiet tick
- **WHEN** a tick has no pace change, take-off, landing, mud, crash, respawn, finish, draw, shot, arrow landing, pickup, target hit, target miss, penalty hit or crowd change
- **THEN** its event list is empty
