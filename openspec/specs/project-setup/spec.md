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
The game SHALL render at the screen size the window's shape calls for: landscape 960×540 when the window is at least as wide as it is tall, otherwise portrait 360 wide and as tall as the window's shape allows within 640 to 780. It SHALL scale to fit the window inside the device's safe-area insets, centered, keeping its aspect ratio, without smoothing. When the window's shape calls for a different screen, the game SHALL switch to it without reloading or restarting the current scene, and every scene SHALL move its contents to the new screen's positions; a running course or Bonus Range SHALL keep its state, tick, score and recording.

#### Scenario: Window is resized
- **WHEN** a landscape-shaped window is resized
- **THEN** the canvas is the largest centered 16:9 size that fits and pixel art is not blurred

#### Scenario: Portrait phone
- **WHEN** the game opens in a 390×844 window
- **THEN** the game is 360×778, scaled to fit and centered, and pixel art is not blurred

#### Scenario: Rotate mid-course
- **WHEN** the window turns from portrait to landscape during a course and back again
- **THEN** the game switches to 960×540 and back to portrait, and the course keeps its tick, score, horseshoes and quiver, with no reload

#### Scenario: Rotate on the end screen
- **WHEN** the window is rotated while the end screen shows
- **THEN** the end screen moves to the new layout and the run's score is recorded once only

#### Scenario: Notch and home bar
- **WHEN** the device reports safe-area insets
- **THEN** the canvas sits entirely inside them

### Requirement: Layout configuration
Screen sizes and on-screen positions SHALL come from a layout config that defines both a landscape screen (960×540) and a portrait screen (360 wide, 640–780 tall), with positions for every scene on both. Scenes SHALL read positions from it. The playfield SHALL be 352 px wide at 1× on both screens: between the HUD side panels in landscape, and between a HUD top bar and a touch controls strip in portrait. Positions measured from the bottom SHALL follow the portrait height.

#### Scenario: Move a title element
- **WHEN** a developer changes the title's start-prompt position in the layout config
- **THEN** it moves on reload with no scene edits

#### Scenario: Portrait screen is defined
- **WHEN** the layout config is loaded in a unit test
- **THEN** it has a portrait screen 360 wide with a height range of 640 to 780

#### Scenario: Everything fits in portrait
- **WHEN** the portrait layout is checked at heights 640 and 780
- **THEN** the top bar, playfield and controls strip don't overlap, every HUD row stays inside the top bar, the touch controls stay inside the strip, and every menu's text and panels stay on screen

#### Scenario: Touch controls clear of the HUD in landscape
- **WHEN** the landscape layout is checked
- **THEN** no touch control overlaps a HUD row or the playfield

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
