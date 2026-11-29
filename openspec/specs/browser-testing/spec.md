# browser-testing Specification

## Purpose
Defines how the game is tested and recorded in a real browser, and the hooks that make it possible.

## Requirements

### Requirement: Browser tests with video
The project SHALL provide a command that starts this project's own servers, runs browser tests, and records a video of each test.

#### Scenario: Run the browser tests
- **WHEN** a developer runs `npm run e2e`
- **THEN** the tests run against servers started from this project and each test leaves a video

#### Scenario: Another game's dev server is running
- **WHEN** the Gun Hands or Splat Attack dev server is running during `npm run e2e`
- **THEN** the tests still run against Saddle Shot

### Requirement: Scene flow coverage
Browser tests SHALL cover boot to Title, Title to the course intro and course, pause and resume in a course and in a Bonus Range, ending a course through the Bonus Range and Tally to the next day, game over back to Title, window scaling, the version label and the placeholder fallback. They SHALL also play a scripted run on a fixed seed from Title through a whole Day 1 course, through Day 1's Bonus Range ridden to its end, and the Tally, to the Day 2 course, checking that the range lines on the Tally and the score and horseshoes carried into Day 2 match the engine's and the tournament's; SHALL cover a crash in a Bonus Range leaving the horseshoes unchanged; SHALL cover losing the last horseshoe on a later day leading to the GAME OVER end screen with the run score and PLAY AGAIN starting a new Day 1; and SHALL cover walking all 7 days and their ranges to the TOURNAMENT WON end screen.

#### Scenario: Flow breaks
- **WHEN** a change stops Pause from resuming the course
- **THEN** `npm run e2e` fails

#### Scenario: Unexpected errors
- **WHEN** any page error or console error other than the dev placeholder warning appears during a flow test
- **THEN** that test fails

#### Scenario: Course never ends
- **WHEN** a change stops a course from reaching its finish line
- **THEN** `npm run e2e` fails

#### Scenario: Carry-over breaks
- **WHEN** a change starts Day 2 with 3 horseshoes and a score of 0 after a clean, scoring Day 1
- **THEN** `npm run e2e` fails

#### Scenario: Range costs a horseshoe
- **WHEN** a change makes a crash in a Bonus Range take a horseshoe
- **THEN** `npm run e2e` fails

### Requirement: Focus-safe tests
Every browser test SHALL ignore the browser's own window focus changes, so a headless page losing focus can't change the game's state.

#### Scenario: Headless page loses focus
- **WHEN** the test browser's window loses focus during a test
- **THEN** the game doesn't see it, while a blur the test sends itself still reaches the game

### Requirement: Dev-only hooks
The game hook used by tests and the debug shortcuts SHALL exist only in development builds.

#### Scenario: Production build
- **WHEN** the production build runs in a browser
- **THEN** `window.__GAME__` is undefined, the `T` and `G` keys do nothing in a course, and the title label is the plain version

### Requirement: Gameplay recording
The project SHALL provide a command that plays a scripted route in a browser and saves a video. The route SHALL start at Title, ride a whole Day 1 course on a fixed seed, shooting at targets along the way, and end on the end screen.

#### Scenario: Record
- **WHEN** a developer runs `npm run record` with the dev server running
- **THEN** a .webm of the whole route is saved in `videos/`, and an .mp4 too when ffmpeg is installed

#### Scenario: Dev server not running
- **WHEN** a developer runs `npm run record` without the dev server
- **THEN** it exits with a message saying to start it
