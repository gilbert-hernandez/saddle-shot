## MODIFIED Requirements

### Requirement: Dev-only hooks
The game hook used by tests and the debug shortcuts SHALL exist only in development builds. Test helpers that edit a ride's engine state SHALL mark that ride's run not recordable.

#### Scenario: Production build
- **WHEN** the production build runs in a browser
- **THEN** `window.__GAME__` is undefined, the `T` and `G` keys do nothing in a course, the record key does nothing on the end screen, and the title label is the plain version

#### Scenario: Helper edits a ride
- **WHEN** a browser test uses a helper that changes the rider, crowd or position during a course
- **THEN** the run that course belongs to is not recordable

## ADDED Requirements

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
