# Spec Delta

## ADDED Requirements

### Requirement: Runs on a course
A run SHALL be created for a seed and a day (1 to 7, Day 1 if none is given), and its state SHALL record both. The run SHALL use the course built for that day and seed, and SHALL NOT copy the course into its state. An invalid day SHALL be rejected with an error naming it.

#### Scenario: Day recorded
- **WHEN** a run is created for seed 12345 and Day 3
- **THEN** its state records seed 12345 and Day 3, and the obstacles it collides with are the ones on Day 3's course for that seed

#### Scenario: Invalid day
- **WHEN** a run is created for day 0 or day 8
- **THEN** creating it throws an error naming the day

## MODIFIED Requirements

### Requirement: Forced forward scrolling
The world SHALL scroll forward on its own every tick by the current speed, and outside a crash the speed SHALL never drop to zero. The world SHALL NOT scroll during a crash. The state SHALL record the rider's distance along the course, which grows every tick it scrolls and moves back only when the rider respawns after a crash.

#### Scenario: No input
- **WHEN** a run receives no input for 600 ticks on a stretch of course with no obstacles
- **THEN** the distance travelled grows every tick, at Trot speed

#### Scenario: Rein at the slowest pace
- **WHEN** rein is pressed at Trot
- **THEN** the pace stays Trot and the world keeps scrolling

#### Scenario: Crash stops scrolling
- **WHEN** the rider is in a crash state
- **THEN** the distance does not change until the crash state ends

### Requirement: Engine events
Each tick SHALL report what happened as a list of events, separate from the state: `paceChanged` with the old and new pace, `jumped` when the rider leaves the ground, `landed` when it touches down, `enteredMud` when it rides onto mud, `crashed` with the obstacle kind and horseshoes left, `respawned` when it restarts after a crash, and `outOfHorseshoes` when the last horseshoe is lost. Each event SHALL carry the tick it happened on.

#### Scenario: Pace event
- **WHEN** spur is pressed at Trot
- **THEN** that tick's events contain exactly one `paceChanged` from Trot to Canter

#### Scenario: Crash event
- **WHEN** the rider rides into a barrel
- **THEN** that tick's events contain exactly one `crashed` naming the barrel

#### Scenario: Quiet tick
- **WHEN** a tick has no pace change, take-off, landing, mud, crash or respawn
- **THEN** its event list is empty
