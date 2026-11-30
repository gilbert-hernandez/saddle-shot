# high-scores Specification

## Purpose
High scores through Arcade Scores v1: the copied client, one score mode per rules version, the entry each recorded run sends, the best shown on the title and end screens, posting runs to the Arcade page when framed, and staying playable when browser storage fails.

## Requirements

### Requirement: Arcade Scores v1 client
The game SHALL save high scores with Arcade Scores v1, through a copy of the Arcade reference client kept unchanged, whose header names its source and protocol version. The game SHALL use the slug `saddle-shot`, SHALL read and write scores only through the client, and SHALL NOT read or write `arcade.player` or any other game's key.

#### Scenario: Client unchanged
- **WHEN** the game's copy of the client is compared with the Arcade repo's reference client it was copied from
- **THEN** the files are identical

#### Scenario: Own key only
- **WHEN** a recordable run ends
- **THEN** the only Arcade key written is `arcade.scores.v1.saddle-shot`

### Requirement: One mode per rules version
Scores SHALL be kept in the mode `tournament-r<rulesVersion>`, built from the build's rules version, so scores made under different rules are never compared or ranked together. Bonus Range points SHALL count toward the tournament score, with no separate mode.

#### Scenario: Current mode
- **WHEN** a build with rules version 6 records a run
- **THEN** the run is recorded in mode `tournament-r6`

#### Scenario: Rules change
- **WHEN** the best in `tournament-r6` is 450 and a build with rules version 7 ends a run scoring 300
- **THEN** the run is recorded in `tournament-r7`, is a new best there, and the `tournament-r6` best stays 450

### Requirement: Recorded run
At the end of every recordable run, won or lost, the game SHALL record one score entry with: the run score; the game version from `package.json`; `timeMs`, the ticks played on every course and range of the run times 1000 divided by the tick rate, rounded down (paused time, intro cards and screens between rides don't count); and `stats` holding only whole numbers, at most 20 of them: `accuracy` (left out when no arrow landed), `bullseyes`, `deadCenters`, `crowdPeak`, `paceBonus`, `days` (days ridden), `seed` and `rulesVersion`, all from the run record's totals. A run that isn't recordable, or that is quit from the pause menu, SHALL record nothing.

#### Scenario: Lost on Day 2
- **WHEN** a recordable run scores 170 after riding 3600 ticks on Day 1's course, 1080 on its range and 900 on Day 2's course
- **THEN** one entry is recorded in `tournament-r6` with score 170, `timeMs` 93000 and `days` 2

#### Scenario: Stats are numbers
- **WHEN** a run's entry is recorded
- **THEN** every value in its `stats` is a whole number, and its keys are only letters and digits

#### Scenario: No arrows
- **WHEN** a recordable run ends with no arrow landed
- **THEN** its entry's `stats` has no `accuracy` key

#### Scenario: Dev key run
- **WHEN** a run that was ended with the end-course dev key reaches the end screen
- **THEN** no entry is recorded and nothing is posted

### Requirement: Best shown
The title screen SHALL show `BEST <n>` with the best in the current mode, and the end screen SHALL show `NEW BEST` when the recorded run set a new best in the current mode, or `BEST <n>` otherwise. A tie SHALL NOT be a new best. Either line SHALL be left out when no best can be read. An unrecordable run's end screen SHALL show the saved best without recording anything.

#### Scenario: First run
- **WHEN** a recordable run ends with no best in its mode
- **THEN** the end screen shows NEW BEST, and the title then shows BEST with that score

#### Scenario: Below the best
- **WHEN** a recordable run ends with a run score of 300 and the best in its mode is 450
- **THEN** the end screen shows BEST 450

#### Scenario: Tie
- **WHEN** a recordable run ends with a run score of 450 and the best in its mode is 450
- **THEN** the end screen shows BEST 450, not NEW BEST

#### Scenario: Nothing saved
- **WHEN** the title shows and no best is saved in the current mode
- **THEN** the title has no best line

### Requirement: Handing runs to the Arcade page
When the game runs inside its Arcade page, each recorded run SHALL be posted to that page by the client as an `arcade:score` message to the game's own origin. Standalone (dev server, tests, any page that doesn't frame it) the run SHALL only be stored. The game itself SHALL make no network requests for scores and SHALL NOT know the server or the player.

#### Scenario: Framed
- **WHEN** a recordable run ends with the game in a same-origin frame
- **THEN** the parent page receives one `arcade:score` message carrying the entry, with the same `id` as the stored pending entry

#### Scenario: Standalone
- **WHEN** a recordable run ends with the game opened directly
- **THEN** nothing is posted, and the entry is stored in `arcade.scores.v1.saddle-shot`

### Requirement: Storage failures
If local storage is missing, blocked, full or holds unreadable data, the game SHALL keep working: no best is shown, no NEW BEST is shown, and the end screen still shows the run score. A framed run SHALL still be posted.

#### Scenario: Storage blocked
- **WHEN** local storage throws on every access and a recordable run ends
- **THEN** the end screen shows the run score with no best line, nothing fails, and a framed game still posts the run
