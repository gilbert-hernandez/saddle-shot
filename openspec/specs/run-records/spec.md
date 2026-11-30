# run-records Specification

## Purpose
Run records: the per-ride stats counted from engine events, the input log scenes record, the replayable record a finished run produces, and verifying it in Node so a score can be checked exactly. It also covers which runs are recordable and the guard that forces a rules-version bump when scores change.

## Requirements

### Requirement: Ride stats
Each ride (a day's course or its Bonus Range) SHALL keep stats counted from what happened in it: arrows landed, arrows that hit a target, bullseyes (ring 10 hits), dead centers, the crowd peak (the highest crowd multiplier reached, 1 when the meter never reached the next level), and the pace bonus. The pace bonus SHALL be the points the pace multiplier added: for each target hit, its points minus what it would have scored at Trot with the same crowd multiplier. Accuracy SHALL be target hits times 100 divided by arrows landed, rounded down, and SHALL have no value when no arrow landed. A Royal Volley's three arrows SHALL count as three arrows. Counting stats SHALL NOT change the engine state, its fingerprints or any score.

#### Scenario: Counted from a ride
- **WHEN** a course has 10 arrows land, 7 of them on targets, 2 in ring 10 and one of those dead center
- **THEN** its stats show 10 arrows landed, 7 hits, accuracy 70, 2 bullseyes and 1 dead center

#### Scenario: Pace bonus
- **WHEN** an arrow fired at Gallop with crowd multiplier x2 hits ring 8 with no dead center
- **THEN** the hit scores 32 points and adds 16 to the pace bonus

#### Scenario: No arrows
- **WHEN** a course ends with no arrow landed
- **THEN** its accuracy has no value and its other counts are 0, with a crowd peak of 1

#### Scenario: Same in Node
- **WHEN** a ride is replayed in Node with the inputs it was played with
- **THEN** its stats are identical to the stats the browser counted

### Requirement: Input recording
The course and Bonus Range scenes SHALL record the input mask of every tick the engine runs, from the ride's first tick up to the tick the ride is ended in the tournament, run-length encoded as `[mask, ticks]` pairs. Ticks that don't run (a paused game, the Bonus Range's intro card) SHALL NOT be recorded. Replaying a ride's recorded inputs from its starting state SHALL reproduce its final state exactly.

#### Scenario: Run-length encoding
- **WHEN** a ride runs 30 ticks with no input, 12 ticks holding Left Draw, then 5 ticks with no input
- **THEN** its inputs are `[[0, 30], [16, 12], [0, 5]]`

#### Scenario: Pause isn't recorded
- **WHEN** the player pauses a course for ten seconds and resumes
- **THEN** the recorded inputs have no ticks for the pause and replay to the same score

### Requirement: Run record
Every recordable run that ends, won or lost, SHALL produce a JSON run record holding: the record format (`saddle-shot-run`), the record version, the game version, the `rulesVersion`, the run seed, the result (`won` or `lost`), the run score, the ticks played (every course and range tick recorded), and for each day ridden in order its day number, its course's recorded inputs, score and stats, and once ridden its Bonus Range's recorded inputs, range score, finish, finishing bonus, points and stats. It SHALL also hold run totals: days ridden, arrows landed, target hits, accuracy, bullseyes, dead centers, the highest crowd peak and the pace bonus, over every course and range. It SHALL NOT hold names, accounts, device details or anything else that identifies the player. A run that is quit from the pause menu SHALL NOT produce a record.

#### Scenario: Lost run
- **WHEN** a recordable run scores 140 on Day 1 and loses its last horseshoe on Day 2
- **THEN** its record has result `lost`, run score claimed as on the end screen, two days with their inputs, Day 1 with its range and Day 2 without one

#### Scenario: Won run
- **WHEN** a recordable run is won
- **THEN** its record has result `won` and seven days, each with its Bonus Range

#### Scenario: Quit
- **WHEN** the player quits a run from the pause menu
- **THEN** no record is made

### Requirement: Recordable runs
A tournament SHALL be recordable only when it starts at Day 1 from a new run and every ride in it was ended with the inputs it was played with. A ride ended by a dev key, a ride whose engine state a dev tool or test helper edited, and a tournament placed at a later day or with a carried score SHALL make the run not recordable. A run that is not recordable SHALL get no run record, SHALL NOT record a high score and SHALL NOT post anything to the Arcade page.

#### Scenario: Dev key
- **WHEN** a dev build's player ends a course with the end-course key
- **THEN** the run is not recordable, and its end screen records no high score

#### Scenario: Edited state
- **WHEN** a browser test makes the rider invulnerable during a course
- **THEN** the run is not recordable

### Requirement: Verify a record
`npm run replays -- <file>` SHALL read a run record and replay it in Node with the same engine and tournament rules the game uses: each day's course from the run seed and the horseshoes carried, then its Bonus Range. It SHALL recompute every course and range score, every stat, the clean-course horseshoes, the run totals, the run score and the result, and SHALL check each ride has settled (finished, out of horseshoes, or a range ended) when its inputs run out, that a lost run's last day is the one that lost it, and that a won run has seven days. It SHALL print the per-day breakdown and exit 0 when everything matches, and exit non-zero otherwise, naming the first difference with the claimed and recomputed values. A record whose `rulesVersion` differs from the build's SHALL be rejected as unverifiable by this build, naming both versions. A malformed record (wrong format or record version, a field of the wrong type, an invalid mask or tick count, more ticks in one ride than the configured limit) SHALL be rejected with a message and no replay.

#### Scenario: Honest record
- **WHEN** `npm run replays -- run.json` runs on a record the game made
- **THEN** it prints the breakdown and exits 0

#### Scenario: Edited score
- **WHEN** a record's run score is raised by hand
- **THEN** verify exits non-zero and reports the claimed and recomputed run score

#### Scenario: Edited inputs
- **WHEN** a record's inputs for Day 1 are changed so Day 1 scores differently
- **THEN** verify exits non-zero, naming Day 1's course score with the claimed and recomputed values

#### Scenario: Unsettled ride
- **WHEN** a record's Day 1 course inputs stop before the rider reaches the finish line
- **THEN** verify exits non-zero, saying Day 1's course didn't end

#### Scenario: Other rules version
- **WHEN** a record's `rulesVersion` is 5 and the build's is 6
- **THEN** verify exits non-zero, saying the record is for rules version 5 and this build plays 6

#### Scenario: Malformed record
- **WHEN** the file isn't a run record, or a mask in it isn't a valid input mask
- **THEN** verify exits non-zero with a message saying what is wrong, without replaying

### Requirement: Rules version guard
The project SHALL keep stored run records in `replays/`, made by the autopilot, each with the `rulesVersion` it was made with and its expected results. They SHALL include a lost run that reaches at least Day 2 and the furthest-reaching run the autopilot makes over the first 500 seeds, which is a won run when any of them wins. `npm run replays` with no file SHALL verify every stored record made with the current `rulesVersion`; when one's results changed, it SHALL fail, name the record and the first difference, ask for a `RULES_VERSION` bump and write nothing. `npm test` SHALL fail the same way. `npm run replays -- --generate` SHALL rewrite the stored records with the current `rulesVersion`.

#### Scenario: Forgotten bump
- **WHEN** a change alters a scoring value and `RULES_VERSION` is not raised
- **THEN** `npm run replays` and `npm test` fail, naming the stored record and asking for a `RULES_VERSION` bump

#### Scenario: Bumped
- **WHEN** `RULES_VERSION` was raised and `npm run replays -- --generate` runs
- **THEN** the stored records are rewritten with the new `rulesVersion`, and `npm run replays` and `npm test` pass

#### Scenario: Nothing changed
- **WHEN** a change affects no score, stat or result
- **THEN** `npm run replays` passes with the stored records unchanged

### Requirement: Last run record kept locally
The browser SHALL keep the last recordable run's record in the game's own local storage key, which contains the game's slug and is outside the `arcade.` namespace. Reading and writing it SHALL be guarded, so missing, blocked or full storage, or an unreadable value, leaves the game working as if nothing was saved. The run record SHALL NOT be sent to the Arcade page or any server.

#### Scenario: Saved after a run
- **WHEN** a recordable run ends
- **THEN** its run record replaces the last one kept

#### Scenario: Unrecordable run
- **WHEN** a run that isn't recordable ends
- **THEN** the last record kept is unchanged

#### Scenario: Storage full
- **WHEN** writing the run record throws because storage is full
- **THEN** the end screen still shows the run score and nothing fails

### Requirement: Download the last record in dev builds
In development builds, a debug key on the end screen SHALL download the last run record as a JSON file that `npm run replays` accepts. Production builds SHALL have no such key.

#### Scenario: Download
- **WHEN** a dev build's player presses the record key on the end screen after a recordable run
- **THEN** the browser saves the run record as a JSON file, and `npm run replays -- <that file>` exits 0

#### Scenario: Nothing to download
- **WHEN** the run wasn't recordable and nothing is saved
- **THEN** the record key does nothing
