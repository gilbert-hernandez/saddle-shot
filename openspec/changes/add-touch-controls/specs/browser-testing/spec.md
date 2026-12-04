## ADDED Requirements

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
