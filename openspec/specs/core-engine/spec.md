# core-engine Specification

## Purpose
Defines the pure, deterministic run engine: how a run's state starts from a seed and advances one fixed tick at a time from player input, so the same seed and inputs always give the same run in browsers and in Node.

## Requirements

### Requirement: Deterministic fixed-tick runs
The engine SHALL advance a run in fixed ticks of 1/60 s. Each tick takes the current state and one input mask and gives the next state and that tick's events. A state SHALL be plain data holding only integers, strings, booleans, arrays and objects, and stepping SHALL NOT change the state passed in. The same seed and the same sequence of input masks SHALL always produce identical states and events.

#### Scenario: Same seed and inputs
- **WHEN** two runs start from the same seed and receive the same input masks for 3,600 ticks
- **THEN** their states and events are identical at every tick

#### Scenario: Different seeds
- **WHEN** two runs start from different seeds
- **THEN** their RNG states differ

#### Scenario: Browser and Node agree
- **WHEN** the engine runs a fixed seed and input script in Node and in the browser
- **THEN** both produce the same final-state fingerprint, which matches the one recorded in the unit tests

#### Scenario: Integer-only state
- **WHEN** any state reached in a test run is inspected
- **THEN** every number in it is an integer

#### Scenario: Input state untouched
- **WHEN** a state is stepped
- **THEN** a deep copy taken before the step still equals the original

### Requirement: Seeded random numbers
The engine SHALL draw random numbers only from a seeded generator whose state is part of the run state. A seed SHALL be an unsigned 32-bit integer; any other seed SHALL be rejected with an error.

#### Scenario: Repeatable sequence
- **WHEN** two generators start from the same seed and draw 1,000 integers below n
- **THEN** both sequences are identical and every value is between 0 and n - 1

#### Scenario: Invalid seed
- **WHEN** a run is started with a negative, fractional or larger than 32-bit seed
- **THEN** the engine throws an error naming the seed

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

### Requirement: Steering within the trail
Holding a steer direction SHALL accelerate the rider sideways up to a top speed; releasing it SHALL slow the rider to a stop. The rider SHALL stay within the 3-tile trail: reaching an edge stops the sideways movement there. Rates, top speed and bounds SHALL come from the rules configuration.

#### Scenario: Accelerating
- **WHEN** steer right is held from a standstill
- **THEN** the sideways speed rises each tick until it reaches the top speed

#### Scenario: Letting go
- **WHEN** steering is released while moving sideways
- **THEN** the sideways speed falls to zero without reversing

#### Scenario: Clamped at the trail edge
- **WHEN** steer left is held for 600 ticks
- **THEN** the rider stops at the trail's left bound, never beyond it, with zero sideways speed

### Requirement: Pace
The rider SHALL have three paces, Trot, Canter and Gallop, each with a forward speed from the rules configuration. A run SHALL start at Trot. A spur press SHALL move one pace faster and a rein press one pace slower, within Trot and Gallop. After a pace change the forward speed SHALL move toward the new pace's speed by a configured amount per tick until it gets there.

#### Scenario: Spur to Gallop
- **WHEN** spur is pressed twice from Trot
- **THEN** the pace is Gallop and the forward speed rises over the following ticks until it equals the Gallop speed

#### Scenario: Spur at Gallop
- **WHEN** spur is pressed at Gallop
- **THEN** the pace stays Gallop and no pace event is emitted

### Requirement: Jump
A jump press SHALL make the rider airborne for a configured number of ticks, with a height that rises and falls back to zero, and then start a cooldown. A jump press while airborne or during the cooldown SHALL do nothing. Steering and pace SHALL keep working while airborne.

#### Scenario: Jump and land
- **WHEN** jump is pressed on the ground with no cooldown
- **THEN** the rider is airborne for exactly the configured ticks, its height is above zero in the middle of the jump, and it is zero again on landing

#### Scenario: Jump during cooldown
- **WHEN** jump is pressed again right after landing
- **THEN** nothing happens until the cooldown has passed

### Requirement: Engine events
Each tick SHALL report what happened as a list of events, separate from the state: `paceChanged` with the old and new pace, `jumped` when the rider leaves the ground, `landed` when it touches down, `enteredMud` when it rides onto mud, `crashed` with the obstacle kind and horseshoes left, `respawned` when it restarts after a crash, `outOfHorseshoes` when the last horseshoe is lost, `finished` when the rider reaches the finish line, `drawStarted` with the side, `fired` with the side, range, arrows left and whether it was a Royal Volley, `drawCancelled` with the side, `dryDraw` with the side, `arrowLanded` with where it landed and whether that is off the playfield, `pickedUp` with the kind and arrows now in the quiver, `targetHit` with the target, ring, dead-center flag, crowd multiplier, points, landing spot and offset from the target's center, `targetMissed` with the target, `penaltyHit` with the penalty object's kind and tile, the points lost and the landing spot, `crowdChanged` with the old and new meter, the new multiplier and the reason (hit, crash, penalty or volley), and `volleyReady` when a Royal Volley is called. Each event SHALL carry the tick it happened on. A `targetHit` or `penaltyHit` SHALL follow the `arrowLanded` of the arrow that made it, in the same tick, and any `crowdChanged` it causes SHALL follow it.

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

### Requirement: Frame-independent stepping
The game SHALL run as many whole engine ticks per rendered frame as the elapsed time calls for, keeping the leftover time for the next frame, and SHALL run no more than a configured number of ticks in one frame.

#### Scenario: Slow and fast frames
- **WHEN** frames of 8 ms, 16.7 ms and 33.3 ms are fed in over one second of total time
- **THEN** 60 ticks run in total

#### Scenario: Long stall
- **WHEN** one frame arrives 2 seconds after the previous one
- **THEN** no more than the configured maximum of ticks run, and the excess time is dropped

### Requirement: Runs on a course
A run SHALL be created for a seed and a day (1 to 7, Day 1 if none is given), and its state SHALL record both. The run SHALL use the course built for that day and seed, and SHALL NOT copy the course into its state. An invalid day SHALL be rejected with an error naming it. A run MAY be created with a number of horseshoes, from 1 to the configured cap; without one it SHALL start with the configured starting number. An invalid number of horseshoes SHALL be rejected with an error naming it. The run's random draws SHALL start from the seed mixed with the day, so that Day 1 starts from the seed itself and every day of one seed draws differently.

#### Scenario: Day recorded
- **WHEN** a run is created for seed 12345 and Day 3
- **THEN** its state records seed 12345 and Day 3, and the obstacles it collides with are the ones on Day 3's course for that seed

#### Scenario: Invalid day
- **WHEN** a run is created for day 0 or day 8
- **THEN** creating it throws an error naming the day

#### Scenario: Carried horseshoes
- **WHEN** a run is created for Day 4 with 2 horseshoes
- **THEN** it starts with 2 horseshoes, and its second crash ends it

#### Scenario: Invalid horseshoes
- **WHEN** a run is created with 0 horseshoes or more than the cap
- **THEN** creating it throws an error naming the number

#### Scenario: Day 1 unchanged
- **WHEN** a run is created for a seed and Day 1, with or without horseshoes given at the starting number
- **THEN** its state is identical to the one created for that seed and Day 1 before this change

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
