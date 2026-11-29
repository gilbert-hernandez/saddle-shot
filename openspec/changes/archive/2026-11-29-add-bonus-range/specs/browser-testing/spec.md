# Spec Delta

## MODIFIED Requirements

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
