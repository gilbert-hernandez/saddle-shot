# game-flow Specification

## Purpose
Playing a course from the title screen to its end and back: how a finished or lost course hands over to the end screen, what the end screen shows, and how the player starts again.

## Requirements

### Requirement: Leaving a finished course
When the day's course is finished, the game SHALL wait until no arrows are in flight and a configured short delay has passed, then stop the course and its HUD and end the day in the tournament. If that was Day 7, the end screen SHALL open as a won tournament with the run score; otherwise the Bonus Range SHALL open, then the Tally, then the next day's course intro, each for the same tournament.

#### Scenario: Ride to the finish
- **WHEN** the rider crosses the finish line of Day 1
- **THEN** shortly after, the course and its HUD stop and the Bonus Range opens for Day 1, followed by the Day 1 Tally and the Day 2 course intro

#### Scenario: Arrow in flight at the finish
- **WHEN** the rider crosses the finish line while an arrow it fired is still in flight toward a target
- **THEN** the course ends only after that arrow has landed, and the day score includes that arrow's points

#### Scenario: Finishing Day 7
- **WHEN** the rider crosses the finish line of Day 7
- **THEN** the end screen opens with the heading TOURNAMENT WON and the run score

### Requirement: Leaving a lost course
When the run is over because the last horseshoe was lost, the game SHALL wait until the crash has played out, no arrows are in flight and a configured short delay has passed, then stop the course and its HUD, end the day in the tournament as lost and open the end screen with the run score.

#### Scenario: Last horseshoe lost
- **WHEN** the rider crashes with one horseshoe left
- **THEN** after the crash plays out the end screen opens with the heading GAME OVER and the run score

#### Scenario: Lost on a later day
- **WHEN** a run scores 140 on Day 1 and then loses its last horseshoe on Day 2 after scoring 30
- **THEN** the end screen shows SCORE 170

### Requirement: End screen
The end screen SHALL show a heading for how the run ended (GAME OVER or TOURNAMENT WON), the run score, a PLAY AGAIN button and a TITLE button. PLAY AGAIN and the Enter key SHALL start a new tournament at the Day 1 course intro, with a new run seed. TITLE SHALL return to the title screen.

#### Scenario: Score shown
- **WHEN** a run ends with a run score of 137
- **THEN** the end screen shows SCORE 137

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
The course intro SHALL show the day number for the tournament's current day. The Tally SHALL show the day's score, whether the course was clean (`+1 HORSESHOE`; `YES` when it was clean but the run already held the cap; `NO` after a crash) and the run score, all from the tournament. The Bonus Range stub SHALL pass the tournament on unchanged.

#### Scenario: Tally after a clean day
- **WHEN** the rider finishes Day 1 with a score of 140 and no crash
- **THEN** the Day 1 Tally shows DAY SCORE 140, CLEAN COURSE +1 HORSESHOE and RUN SCORE 140

#### Scenario: Tally after a crash
- **WHEN** the rider finishes Day 2 with a score of 60 after a crash, with 140 from Day 1
- **THEN** the Day 2 Tally shows DAY SCORE 60, CLEAN COURSE NO and RUN SCORE 200
