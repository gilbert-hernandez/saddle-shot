# game-flow Specification

## Purpose
Playing a course from the title screen to its end and back: how a finished or lost course hands over to the end screen, what the end screen shows, and how the player starts again.

## Requirements

### Requirement: Leaving a finished course
When the day's course is finished, the game SHALL wait until no arrows are in flight and a configured short delay has passed, then stop the course and its HUD, end the day's course in the tournament and open that day's Bonus Range, Day 7 included.

#### Scenario: Ride to the finish
- **WHEN** the rider crosses the finish line of Day 1
- **THEN** shortly after, the course and its HUD stop and the Bonus Range opens for Day 1

#### Scenario: Arrow in flight at the finish
- **WHEN** the rider crosses the finish line while an arrow it fired is still in flight toward a target
- **THEN** the course ends only after that arrow has landed, and the day score includes that arrow's points

#### Scenario: Finishing Day 7
- **WHEN** the rider crosses the finish line of Day 7
- **THEN** Day 7's Bonus Range opens, not the end screen

### Requirement: Leaving a lost course
When the run is over because the last horseshoe was lost, the game SHALL wait until the crash has played out, no arrows are in flight and a configured short delay has passed, then stop the course and its HUD, end the day in the tournament as lost and open the end screen with the run score.

#### Scenario: Last horseshoe lost
- **WHEN** the rider crashes with one horseshoe left
- **THEN** after the crash plays out the end screen opens with the heading GAME OVER and the run score

#### Scenario: Lost on a later day
- **WHEN** a run scores 140 on Day 1 and then loses its last horseshoe on Day 2 after scoring 30
- **THEN** the end screen shows SCORE 170

### Requirement: End screen
The end screen SHALL show a heading for how the run ended (GAME OVER or TOURNAMENT WON), the run score, the best line, the run breakdown, a PLAY AGAIN button and a TITLE button. The best line SHALL read `NEW BEST` when the recorded run set a new best in the current score mode (see `high-scores`), `BEST <n>` with the saved best otherwise, and SHALL be left out when no best can be read. The breakdown SHALL show one row for each day ridden, in order, with the day number, the course score and the Bonus Range's points (`-` when that day's range wasn't ridden), and a run summary: `CLEAN COURSES <n>` and `RANGES FINISHED <n>`, then, only when every course and range of the run kept its stats, the run's `ACCURACY <n>%` (or `ACCURACY -` when no arrow landed), `BULLSEYES <n>`, `DEAD CENTERS <n>`, `CROWD PEAK x<n>` and `PACE BONUS <points>` over every course and range. Every value SHALL come from the tournament. For a run started at Day 1 (every run outside development tools), the day rows' course scores and range points SHALL add up to the run score. PLAY AGAIN and the Enter key SHALL start a new tournament at the Day 1 course intro, with a new run seed. TITLE SHALL return to the title screen.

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

#### Scenario: Breakdown after a loss
- **WHEN** a run scores 140 on Day 1 with 285 from its range, then loses its last horseshoe on Day 2 after scoring 30
- **THEN** the end screen shows GAME OVER, SCORE 455, a row for Day 1 with 140 and 285, a row for Day 2 with 30 and -, and CLEAN COURSES and RANGES FINISHED with the run's counts

#### Scenario: Breakdown after a win
- **WHEN** a run finishes Day 7's Bonus Range
- **THEN** the end screen shows TOURNAMENT WON, seven day rows whose scores and range points add up to the run score, and the run summary

#### Scenario: Summary stats
- **WHEN** a recordable run ends after 40 arrows landed, 30 on targets, 6 bullseyes, 2 dead centers, a highest crowd peak of x4 and 150 points from pace over its courses and ranges
- **THEN** the run summary shows ACCURACY 75%, BULLSEYES 6, DEAD CENTERS 2, CROWD PEAK x4 and PACE BONUS 150

#### Scenario: Stats missing
- **WHEN** a run ends in which a course was ended by a dev key
- **THEN** the run summary shows CLEAN COURSES and RANGES FINISHED but no accuracy, bullseyes, dead centers, crowd peak or pace bonus lines

#### Scenario: Play again
- **WHEN** the player presses PLAY AGAIN or Enter on the end screen
- **THEN** the Day 1 course intro shows, then a new course starts with score 0, a full quiver and the starting number of horseshoes

#### Scenario: Back to title
- **WHEN** the player presses TITLE on the end screen
- **THEN** the title screen shows

### Requirement: Fixed seed in development
In development builds, a `seed` query parameter in the page URL holding an unsigned 32-bit integer SHALL fix the run seed of every tournament started on that page, so tests and recordings ride known courses. Without it, or in a production build, each tournament SHALL use a new run seed. Every day of one tournament SHALL use that tournament's run seed.

#### Scenario: Seed from the URL
- **WHEN** the dev build is opened with `?seed=12345` and a tournament is started twice
- **THEN** both use run seed 12345 and the same Day 1 course

#### Scenario: Production ignores the seed
- **WHEN** the production build is opened with `?seed=12345`
- **THEN** tournaments don't use run seed 12345 unless chance picks it

#### Scenario: One seed per tournament
- **WHEN** a production tournament goes from Day 1 to Day 2
- **THEN** Day 2's course is the Day 2 course for the same run seed as Day 1

### Requirement: Between days
The course intro SHALL show the day number for the tournament's current day, and under it a one-line rules hint for that day from a configured table holding one hint for each of the 7 days. The Tally SHALL show, in order, the day's score; the day's course stats: accuracy (`ACCURACY <n>%`, or `ACCURACY -` when no arrow landed), bullseyes (`BULLSEYES <n>`), dead centers (`DEAD CENTERS <n>`), the crowd peak (`CROWD PEAK x<n>`) and the pace bonus (`PACE BONUS <points>`); whether the course was clean (`+1 HORSESHOE`; `YES` when it was clean but the run already held the cap; `NO` after a crash); the Bonus Range's points (`BONUS RANGE <points>`); whether the range was finished (`RANGE FINISH +<bonus>` or `RANGE FINISH NO`); and the run score, all from the tournament. When a day's course has no stats (it was ended by a dev key), the course stats lines SHALL be left out.

#### Scenario: Intro hint
- **WHEN** the Day 1 course intro shows
- **THEN** it shows DAY 1, of 7 and Day 1's hint, which explains holding a draw key and releasing to fire

#### Scenario: Hint per day
- **WHEN** the Day 2 course intro shows
- **THEN** it shows Day 2's hint, which differs from Day 1's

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

### Requirement: Playing the Bonus Range
The Bonus Range SHALL open on an intro card showing BONUS RANGE, the day and the time limit, with a START button. START or the Enter key SHALL start the ride. The ride SHALL use the same controls, views and pause as a course, with the HUD on top. When the range ends (finish line, crash played out, or time up) the game SHALL wait until no arrows are in flight and a configured short delay has passed, then stop the range and its HUD and end the range in the tournament. If that was Day 7's range, the end screen SHALL open as a won tournament with the run score; otherwise the Tally SHALL open, then the next day's course intro, each for the same tournament.

#### Scenario: Intro card
- **WHEN** the Bonus Range opens after Day 2
- **THEN** it shows BONUS RANGE, Day 2 and the time limit, and the ride starts only after START or Enter

#### Scenario: Range to Tally
- **WHEN** the rider crosses Day 1's range finish line
- **THEN** shortly after, the Day 1 Tally opens, followed by the Day 2 course intro

#### Scenario: Crash in a range
- **WHEN** the rider crashes in Day 2's range holding 1 horseshoe
- **THEN** after the crash plays out the Day 2 Tally opens and Day 3 starts with 1 horseshoe

#### Scenario: Last range won
- **WHEN** Day 7's Bonus Range ends
- **THEN** the end screen opens with the heading TOURNAMENT WON and the run score, including Day 7's range points

#### Scenario: Pause in a range
- **WHEN** the player presses Esc during a range and then resumes
- **THEN** the range and its timer stop while paused and continue afterwards

### Requirement: Pause menu
During a running course or Bonus Range, Esc SHALL open the pause menu over the stopped ride and its HUD, showing PAUSED and the buttons RESUME, RESTART, QUIT and SOUND. RESUME, or Esc once the menu has been open for a configured short time, SHALL close the menu and continue the ride from where it stopped. RESTART SHALL abandon the run and start a new tournament at the Day 1 course intro with a new run seed (the URL seed in development builds). QUIT SHALL abandon the run and return to the title screen. A run abandoned by RESTART or QUIT SHALL record no score and leave no run record. SOUND SHALL toggle sound on and off as the sound capability's mute toggle describes, and SHALL leave the menu open.

The pause menu SHALL also open, as if Esc had been pressed, when the window loses focus or the page is hidden while a course or Bonus Range is running. If the window lost focus or the page was hidden and has not got it back by the time a course or Bonus Range starts, the pause menu SHALL open on that ride's first frame. Focus loss SHALL do nothing on the Bonus Range's intro card, on screens that aren't rides, or while the pause menu is already open.

The pause menu SHALL also open, as if Esc had been pressed, when the screen switches between portrait and landscape while a course or Bonus Range is running, and when the touch pause button is tapped. A change of portrait height alone SHALL NOT open it. Like focus loss, a rotation SHALL do nothing on the Bonus Range's intro card, on screens that aren't rides, or while the pause menu is already open; an open pause menu SHALL move to the new layout.

#### Scenario: Menu buttons
- **WHEN** the player presses Esc during a course
- **THEN** the course and its HUD stop, and PAUSED, RESUME, RESTART, QUIT and SOUND show

#### Scenario: Sound toggled while paused
- **WHEN** the player presses SOUND: ON in the pause menu
- **THEN** the button reads SOUND: OFF, the menu stays open, and RESUME continues the course from the same tick

#### Scenario: Restart
- **WHEN** the player presses RESTART while paused on Day 3 with a run score of 600
- **THEN** the Day 1 course intro shows, then a course starts with score 0, a full quiver, the starting horseshoes and a new run seed

#### Scenario: Restart records nothing
- **WHEN** the player restarts or quits a recordable run from the pause menu
- **THEN** no score entry is added, the saved best is unchanged and no run record is saved

#### Scenario: Quit
- **WHEN** the player presses QUIT while paused in a Bonus Range
- **THEN** the range and its HUD stop and the title screen shows

#### Scenario: Focus lost
- **WHEN** the window loses focus during a course
- **THEN** the pause menu opens, the course stops, and RESUME continues it from the same tick

#### Scenario: Page hidden in a range
- **WHEN** the page is hidden during a Bonus Range ride
- **THEN** the pause menu opens and the range's clock stops

#### Scenario: Focus lost on the range intro card
- **WHEN** the window loses focus while the Bonus Range's intro card shows
- **THEN** the pause menu doesn't open, and the card still waits for START or Enter

#### Scenario: Focus lost during the course intro
- **WHEN** the window loses focus while the course intro shows and it moves on to the course by itself
- **THEN** the course opens with the pause menu already showing and no tick played

#### Scenario: Second blur while paused
- **WHEN** the window loses focus while the pause menu is open
- **THEN** the menu stays open and nothing else changes

#### Scenario: Rotated mid-course
- **WHEN** the screen turns from portrait to landscape during a course
- **THEN** the pause menu opens in the landscape layout, and RESUME continues the course from the same tick

#### Scenario: Browser bar changes the height
- **WHEN** the portrait height changes from 778 to 700 during a course
- **THEN** the course moves to the new layout and keeps running, and the pause menu doesn't open

#### Scenario: Rotated on the range intro card
- **WHEN** the screen is rotated while the Bonus Range's intro card shows
- **THEN** the card moves to the new layout, the pause menu doesn't open, and the card still waits for START
