# project-setup Specification

## Purpose
Defines how Saddle Shot is run and built, how it fills the window, where layout and tunables live, and its scene flow skeleton.

## Requirements

### Requirement: Local development and production build
The project SHALL provide npm scripts for a hot-reload dev server, a static production build, a preview of that build, and unit tests.

#### Scenario: Dev server
- **WHEN** a developer runs `npm install` and then `npm run dev`
- **THEN** the printed URL shows the game with no console errors

#### Scenario: Static build
- **WHEN** a developer runs `npm run build`
- **THEN** `dist/` runs from any static web server and any sub-path, with no backend

### Requirement: Fixed base resolution with crisp scaling
The game SHALL render at 960×540 and scale to fit the window, centered, keeping its aspect ratio, without smoothing.

#### Scenario: Window is resized
- **WHEN** the window is resized
- **THEN** the canvas is the largest centered 16:9 size that fits and pixel art is not blurred

### Requirement: Layout configuration
Screen sizes and on-screen positions SHALL come from a layout config that defines both a landscape screen (960×540) and a portrait screen (360 wide, 640–780 tall), and scenes SHALL read positions from it.

#### Scenario: Move a title element
- **WHEN** a developer changes the title's start-prompt position in the layout config
- **THEN** it moves on reload with no scene edits

#### Scenario: Portrait screen is defined
- **WHEN** the layout config is loaded in a unit test
- **THEN** it has a portrait screen 360 wide with a height range of 640 to 780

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

### Requirement: Centralized configuration
Display, playfield and gameplay tunables SHALL live in configuration modules under `src/config/`, outside scene code.

#### Scenario: Change a setting
- **WHEN** a developer changes the background color in config
- **THEN** the game uses it on reload with no scene edits
