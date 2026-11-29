# Spec Delta

## MODIFIED Requirements

### Requirement: Scene flow coverage
Browser tests SHALL cover boot to Title, Title to the course intro and course, pause and resume, ending a course through the Bonus Range and Tally to the next day, game over back to Title, window scaling, the version label and the placeholder fallback. They SHALL also play a scripted run on a fixed seed from Title through a whole Day 1 course to the end screen, checking that the score shown matches the engine's and that PLAY AGAIN starts a new Day 1, and SHALL cover losing the last horseshoe leading to the GAME OVER end screen.

#### Scenario: Flow breaks
- **WHEN** a change stops Pause from resuming the course
- **THEN** `npm run e2e` fails

#### Scenario: Unexpected errors
- **WHEN** any page error or console error other than the dev placeholder warning appears during a flow test
- **THEN** that test fails

#### Scenario: Course never ends
- **WHEN** a change stops a course from reaching its finish line
- **THEN** `npm run e2e` fails

### Requirement: Gameplay recording
The project SHALL provide a command that plays a scripted route in a browser and saves a video. The route SHALL start at Title, ride a whole Day 1 course on a fixed seed, shooting at targets along the way, and end on the end screen.

#### Scenario: Record
- **WHEN** a developer runs `npm run record` with the dev server running
- **THEN** a .webm of the whole route is saved in `videos/`, and an .mp4 too when ffmpeg is installed

#### Scenario: Dev server not running
- **WHEN** a developer runs `npm run record` without the dev server
- **THEN** it exits with a message saying to start it
