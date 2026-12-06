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
Browser tests SHALL cover boot to Title, Title to the course intro and course, pause and resume in a course and in a Bonus Range, ending a course through the Bonus Range and Tally to the next day, game over back to Title, window scaling, the version label and the placeholder fallback. They SHALL also play a scripted run on a fixed seed from Title through a whole Day 1 course, through Day 1's Bonus Range ridden to its end, and the Tally, to the Day 2 course, checking that the range lines on the Tally and the score and horseshoes carried into Day 2 match the engine's and the tournament's; SHALL cover a crash in a Bonus Range leaving the horseshoes unchanged; SHALL cover losing the last horseshoe on a later day leading to the GAME OVER end screen with the run score, its day rows and run summary, and PLAY AGAIN starting a new Day 1; and SHALL cover walking all 7 days and their ranges to the TOURNAMENT WON end screen with seven day rows that add up to the run score. They SHALL cover the pause menu's RESTART starting a new Day 1 intro from a later day and recording no score, a blur sent by the test opening the pause menu in a course and in a Bonus Range ride but not on the range's intro card, and a blur during the course intro leaving the course paused on its first frame. One full-flow test SHALL walk, through real keyboard and mouse input, from Title through the Day 1 intro (checking the day's hint), a Day 1 course (checking the HUD's draw meter while a draw is held and a hit popup's ring line), the pause menu, the Bonus Range, the Tally and the next day's intro, and on to an end screen and PLAY AGAIN, failing on any page or console error.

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

#### Scenario: Blur no longer pauses
- **WHEN** a change stops focus loss from opening the pause menu during a course
- **THEN** `npm run e2e` fails

#### Scenario: Breakdown doesn't add up
- **WHEN** a change makes the end screen's day rows disagree with the tournament's day records or the run score
- **THEN** `npm run e2e` fails

#### Scenario: Restart keeps the run
- **WHEN** a change makes RESTART carry the score, day or horseshoes of the abandoned run
- **THEN** `npm run e2e` fails

### Requirement: Focus-safe tests
Every browser test SHALL ignore the browser's own window focus changes, so a headless page losing focus can't change the game's state.

#### Scenario: Headless page loses focus
- **WHEN** the test browser's window loses focus during a test
- **THEN** the game doesn't see it, while a blur the test sends itself still reaches the game

### Requirement: Dev-only hooks
The game hook used by tests and the debug shortcuts SHALL exist only in development builds. Test helpers that edit a ride's engine state SHALL mark that ride's run not recordable.

#### Scenario: Production build
- **WHEN** the production build runs in a browser
- **THEN** `window.__GAME__` is undefined, the `T` and `G` keys do nothing in a course, the record key does nothing on the end screen, and the title label is the plain version

#### Scenario: Helper edits a ride
- **WHEN** a browser test uses a helper that changes the rider, crowd or position during a course
- **THEN** the run that course belongs to is not recordable

### Requirement: Gameplay recording
The project SHALL provide a command that plays a scripted route in a browser and saves a video. The route SHALL start at Title, ride a whole Day 1 course on a fixed seed, shooting at targets along the way, and end on the end screen.

#### Scenario: Record
- **WHEN** a developer runs `npm run record` with the dev server running
- **THEN** a .webm of the whole route is saved in `videos/`, and an .mp4 too when ffmpeg is installed

#### Scenario: Dev server not running
- **WHEN** a developer runs `npm run record` without the dev server
- **THEN** it exits with a message saying to start it

### Requirement: Run record coverage
Browser tests SHALL play a run on a fixed seed with real per-tick input and no state edits until it ends, and SHALL check that the end screen shows the run score and NEW BEST, that `arcade.scores.v1.saddle-shot` holds the entry in mode `tournament-r<rulesVersion>` with that score, that a run record was saved, and that verifying that record with the same code Node uses passes with the score shown. They SHALL play a run with the game framed by a same-origin test page and check that the page receives one `arcade:score` message with the run score. They SHALL also check that the title shows the best afterwards, that the Tally's course stats lines match the stats on the tournament's day record, and that blocked local storage leaves the end screen working with no best line.

#### Scenario: Record verifies
- **WHEN** a browser test plays a run to its end screen
- **THEN** the saved run record verifies, and its run score equals the score on the end screen and in the stored score entry

#### Scenario: Framed post
- **WHEN** a browser test plays a run to its end inside a same-origin frame
- **THEN** the parent receives one `arcade:score` message whose score equals the end screen's

#### Scenario: Breakdown matches
- **WHEN** a change makes the Tally's ACCURACY line disagree with the day record's stats
- **THEN** `npm run e2e` fails

#### Scenario: Storage blocked in the browser
- **WHEN** a browser test blocks local storage and plays a run to its end
- **THEN** the end screen shows the run score and no best line, with no page errors

### Requirement: Mobile viewport coverage
Browser tests SHALL run on emulated phones with touch, in a portrait viewport (390×844) and a landscape viewport (844×390). They SHALL cover:
- a course started from Title by tapping, and ridden by touch alone: steering, spurring and reining with the thumb stick, drawing and firing with the L and R buttons, and jumping, with steer, draw and jump held together at least once;
- the pause button opening the pause menu, and RESUME by tap;
- rotating between portrait and landscape mid-course: the game size changes, the pause menu opens, and after RESUME the course continues from the same tick with the same score, horseshoes and quiver;
- rotating on the end screen recording the score once;
- the HUD in the portrait top bar and the touch controls inside the strip below the playfield;
- the game staying inside the window with no page scroll or zoom after touch drags and double taps.

Touch SHALL be sent as real touch events, with several touch points at once where a test needs them. These tests SHALL fail on any page or console error other than the dev placeholder warning.

#### Scenario: Touch stops reaching the engine
- **WHEN** a change stops the L button from starting a draw
- **THEN** `npm run e2e` fails

#### Scenario: Rotation restarts the course
- **WHEN** a change makes a rotation restart the course or reset its score
- **THEN** `npm run e2e` fails

#### Scenario: Portrait HUD over the playfield
- **WHEN** a change places a HUD row over the portrait playfield
- **THEN** `npm run e2e` or `npm test` fails

#### Scenario: Page zooms
- **WHEN** a change lets a double tap on the game zoom the page
- **THEN** `npm run e2e` fails

### Requirement: Sound coverage
Development builds SHALL keep a log of the sounds the game starts (key and engine tick or time) that browser tests can read and clear. It SHALL list sounds that were started, not ones dropped while muted or before the first input. Browser tests SHALL cover:
- a course ridden by a test script that fires, hits a target, misses, jumps and changes pace, logging the twang, a thunk, the miss thud, the jump and landing, the pace sounds and hoofbeats;
- the pause menu's SOUND button and M muting sound, with the log staying empty while muted;
- the mute choice surviving a page reload;
- an idle title screen logging nothing before the first input.

These tests SHALL pass in headless browsers with no audio device.

#### Scenario: Ride sounds stop playing
- **WHEN** a change stops engine events from reaching the sound player
- **THEN** `npm run e2e` fails

#### Scenario: Mute forgotten
- **WHEN** a change stops saving the mute choice
- **THEN** `npm run e2e` fails

#### Scenario: Sound before input
- **WHEN** a change plays a sound on the title screen before any input
- **THEN** `npm run e2e` fails
