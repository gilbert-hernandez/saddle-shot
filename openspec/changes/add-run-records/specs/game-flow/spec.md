## MODIFIED Requirements

### Requirement: End screen
The end screen SHALL show a heading for how the run ended (GAME OVER or TOURNAMENT WON), the run score, the best line, a PLAY AGAIN button and a TITLE button. The best line SHALL read `NEW BEST` when the recorded run set a new best in the current score mode (see `high-scores`), `BEST <n>` with the saved best otherwise, and SHALL be left out when no best can be read. PLAY AGAIN and the Enter key SHALL start a new tournament at the Day 1 course intro, with a new run seed. TITLE SHALL return to the title screen.

#### Scenario: Score shown
- **WHEN** a run ends with a run score of 137
- **THEN** the end screen shows SCORE 137

#### Scenario: New best shown
- **WHEN** a recordable run ends with a run score of 520 and the best in its score mode is 450
- **THEN** the end screen shows SCORE 520 and NEW BEST

#### Scenario: Best shown
- **WHEN** a recordable run ends with a run score of 300 and the best in its score mode is 450
- **THEN** the end screen shows SCORE 300 and BEST 450

#### Scenario: Unrecordable run
- **WHEN** a run that isn't recordable ends with a run score of 900 and the saved best is 450
- **THEN** the end screen shows SCORE 900 and BEST 450, and the saved best stays 450

#### Scenario: Play again
- **WHEN** the player presses PLAY AGAIN or Enter on the end screen
- **THEN** the Day 1 course intro shows, then a new course starts with score 0, a full quiver and the starting number of horseshoes

#### Scenario: Back to title
- **WHEN** the player presses TITLE on the end screen
- **THEN** the title screen shows

### Requirement: Between days
The course intro SHALL show the day number for the tournament's current day. The Tally SHALL show, in order, the day's score; the day's course stats: accuracy (`ACCURACY <n>%`, or `ACCURACY -` when no arrow landed), bullseyes (`BULLSEYES <n>`), dead centers (`DEAD CENTERS <n>`), the crowd peak (`CROWD PEAK x<n>`) and the pace bonus (`PACE BONUS <points>`); whether the course was clean (`+1 HORSESHOE`; `YES` when it was clean but the run already held the cap; `NO` after a crash); the Bonus Range's points (`BONUS RANGE <points>`); whether the range was finished (`RANGE FINISH +<bonus>` or `RANGE FINISH NO`); and the run score, all from the tournament. When a day's course has no stats (it was ended by a dev key), the course stats lines SHALL be left out.

#### Scenario: Tally after a clean day
- **WHEN** the rider finishes Day 1 with a score of 140 and no crash, then finishes its range with a range score of 85
- **THEN** the Day 1 Tally shows DAY SCORE 140, the course stats lines, CLEAN COURSE +1 HORSESHOE, BONUS RANGE 285, RANGE FINISH +200 and RUN SCORE 425

#### Scenario: Tally after a crash
- **WHEN** the rider finishes Day 2 with a score of 60 after a crash, with 225 from Day 1, then crashes in the range with a range score of 30
- **THEN** the Day 2 Tally shows DAY SCORE 60, the course stats lines, CLEAN COURSE NO, BONUS RANGE 30, RANGE FINISH NO and RUN SCORE 315

#### Scenario: Course stats
- **WHEN** Day 1's course had 20 arrows land, 15 on targets, 4 bullseyes, 1 dead center, a crowd peak of x3 and 96 points from pace
- **THEN** its Tally shows ACCURACY 75%, BULLSEYES 4, DEAD CENTERS 1, CROWD PEAK x3 and PACE BONUS 96, between DAY SCORE and CLEAN COURSE

#### Scenario: No arrows landed
- **WHEN** Day 1's course ends with no arrow landed
- **THEN** its Tally shows ACCURACY -, BULLSEYES 0, DEAD CENTERS 0, CROWD PEAK x1 and PACE BONUS 0
