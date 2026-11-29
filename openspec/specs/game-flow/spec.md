# game-flow Specification

## Purpose
Playing a course from the title screen to its end and back: how a finished or lost course hands over to the end screen, what the end screen shows, and how the player starts again.

## Requirements

### Requirement: Leaving a finished course
When the run is finished, the game SHALL wait until no arrows are in flight and a configured short delay has passed, then stop the course and its HUD and open the end screen as a completed course, passing it the run's final score and day.

#### Scenario: Ride to the finish
- **WHEN** the rider crosses the finish line of Day 1
- **THEN** the end screen opens shortly after with the heading COURSE COMPLETE and the run's final score, and the course and its HUD are no longer running

#### Scenario: Arrow in flight at the finish
- **WHEN** the rider crosses the finish line while an arrow it fired is still in flight toward a target
- **THEN** the end screen opens only after that arrow has landed, and the score it shows includes that arrow's points

### Requirement: Leaving a lost course
When the run is over because the last horseshoe was lost, the game SHALL wait until the crash has played out, no arrows are in flight and a configured short delay has passed, then stop the course and its HUD and open the end screen as a lost course, passing it the run's final score and day.

#### Scenario: Last horseshoe lost
- **WHEN** the rider crashes with one horseshoe left
- **THEN** after the crash plays out the end screen opens with the heading GAME OVER and the run's final score

### Requirement: End screen
The end screen SHALL show a heading for how the course ended (COURSE COMPLETE or GAME OVER), the final score it was given, a PLAY AGAIN button and a TITLE button. PLAY AGAIN and the Enter key SHALL start a new Day 1 through the course intro, with a new seed. TITLE SHALL return to the title screen. The dev-only walk through the stub tournament SHALL still reach the end screen with the heading TOURNAMENT WON.

#### Scenario: Score shown
- **WHEN** a course ends with a score of 137
- **THEN** the end screen shows SCORE 137

#### Scenario: Play again
- **WHEN** the player presses PLAY AGAIN or Enter on the end screen
- **THEN** the Day 1 course intro shows, then a new course starts with score 0, a full quiver and all horseshoes

#### Scenario: Back to title
- **WHEN** the player presses TITLE on the end screen
- **THEN** the title screen shows

### Requirement: Fixed seed in development
In development builds, a `seed` query parameter in the page URL holding an unsigned 32-bit integer SHALL fix the seed of every course started on that page, so tests and recordings ride a known course. Without it, or in a production build, each course SHALL use a new seed.

#### Scenario: Seed from the URL
- **WHEN** the dev build is opened with `?seed=12345` and Day 1 is started twice
- **THEN** both runs use seed 12345 and the same course

#### Scenario: Production ignores the seed
- **WHEN** the production build is opened with `?seed=12345`
- **THEN** courses don't use seed 12345 unless chance picks it
