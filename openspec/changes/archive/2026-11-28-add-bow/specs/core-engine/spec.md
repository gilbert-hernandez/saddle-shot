# Spec Delta

## ADDED Requirements

### Requirement: Per-tick input mask
Each tick's input SHALL be one integer whose bits mean steer left, steer right, spur, rein, draw left, draw right and jump. Steer bits act every tick they are set, and setting both cancels them. Spur, rein and jump act only on the tick their bit turns on. Draw bits act while held: holding one draws the bow on that side and letting go releases it.

#### Scenario: Opposite steering cancels
- **WHEN** steer left and steer right are both held
- **THEN** the rider steers as if neither were held

#### Scenario: Held spur acts once
- **WHEN** spur is held for 60 ticks at Trot
- **THEN** the pace becomes Canter once and stays Canter

#### Scenario: Draw bits act
- **WHEN** the same run is played once with a draw bit held and released and once without
- **THEN** the run with the draw has one arrow fewer in its quiver

## MODIFIED Requirements

### Requirement: Engine events
Each tick SHALL report what happened as a list of events, separate from the state: `paceChanged` with the old and new pace, `jumped` when the rider leaves the ground, `landed` when it touches down, `enteredMud` when it rides onto mud, `crashed` with the obstacle kind and horseshoes left, `respawned` when it restarts after a crash, `outOfHorseshoes` when the last horseshoe is lost, `drawStarted` with the side, `fired` with the side, range and arrows left, `drawCancelled` with the side, `dryDraw` with the side, `arrowLanded` with where it landed and whether that is off the playfield, and `pickedUp` with the kind and arrows now in the quiver. Each event SHALL carry the tick it happened on.

#### Scenario: Pace event
- **WHEN** spur is pressed at Trot
- **THEN** that tick's events contain exactly one `paceChanged` from Trot to Canter

#### Scenario: Crash event
- **WHEN** the rider rides into a barrel
- **THEN** that tick's events contain exactly one `crashed` naming the barrel

#### Scenario: Fire event
- **WHEN** a draw is released after the minimum draw
- **THEN** that tick's events contain exactly one `fired` with the side and the arrows left

#### Scenario: Quiet tick
- **WHEN** a tick has no pace change, take-off, landing, mud, crash, respawn, draw, shot, arrow landing or pickup
- **THEN** its event list is empty

## REMOVED Requirements

### Requirement: Input mask
**Reason**: Its "draw bits reserved" rule ends with the bow. Replaced by "Per-tick input mask", which keeps the steer, spur, rein and jump rules and makes the draw bits act.
**Migration**: None. Nothing depended on draw bits doing nothing except the determinism test that compared runs with and without them, which is replaced.
