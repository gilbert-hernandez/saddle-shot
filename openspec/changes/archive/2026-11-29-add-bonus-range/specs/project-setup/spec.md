# Spec Delta

## MODIFIED Requirements

### Requirement: Scene flow skeleton
The game SHALL go from loading to title to course intro to a course with a UI overlay, then to a playable Bonus Range with the same overlay, and SHALL have Tally, Pause and GameOver screens.

#### Scenario: Start a run
- **WHEN** the player leaves the title screen
- **THEN** a new tournament starts, the course intro for Day 1 shows, then the Course scene starts with the UI overlay on top

#### Scenario: Pause and resume
- **WHEN** the player presses Esc in a course and then resumes
- **THEN** the Pause screen opens over a stopped course and the course continues afterwards

#### Scenario: Walk the tournament during development
- **WHEN** debug mode is on and the developer presses the end-course key in a course, then START and the end-course key again in the Bonus Range
- **THEN** the day ends as finished with its current score and horseshoes (with the clean-course horseshoe if there was no crash), the Bonus Range ends as finished with its score so far and the finishing bonus, the Tally shows, then the course intro for the next day, and after Day 7's range the GameOver screen with the heading TOURNAMENT WON

#### Scenario: Reach game over during development
- **WHEN** debug mode is on and the developer presses the game-over key in a course
- **THEN** the run ends as lost, the GameOver screen opens with the run score and can return to the title

#### Scenario: Game-over key in a range
- **WHEN** debug mode is on and the developer presses the game-over key in a Bonus Range
- **THEN** nothing happens, since a range can't lose the run

#### Scenario: Debug keys in a production build
- **WHEN** the production build is running
- **THEN** the end-course and game-over keys do nothing
