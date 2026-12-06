# Spec Delta

## MODIFIED Requirements

### Requirement: Pause menu
During a running course or Bonus Range, Esc SHALL open the pause menu over the stopped ride and its HUD, showing PAUSED and the buttons RESUME, RESTART, QUIT and SOUND. RESUME, or Esc once the menu has been open for a configured short time, SHALL close the menu and continue the ride from where it stopped. RESTART SHALL abandon the run and start a new tournament at the Day 1 course intro with a new run seed (the URL seed in development builds). QUIT SHALL abandon the run and return to the title screen. A run abandoned by RESTART or QUIT SHALL record no score and leave no run record. SOUND SHALL toggle sound on and off as the sound capability's mute toggle describes, and SHALL leave the menu open.

The pause menu SHALL also open, as if Esc had been pressed, when the window loses focus or the page is hidden while a course or Bonus Range is running. If the window lost focus or the page was hidden and has not got it back by the time a course or Bonus Range starts, the pause menu SHALL open on that ride's first frame. Focus loss SHALL do nothing on the Bonus Range's intro card, on screens that aren't rides, or while the pause menu is already open.

The pause menu SHALL also open, as if Esc had been pressed, when the screen switches between portrait and landscape while a course or Bonus Range is running, and when the touch pause button is tapped. A change of portrait height alone SHALL NOT open it. Like focus loss, a rotation SHALL do nothing on the Bonus Range's intro card, on screens that aren't rides, or while the pause menu is already open; an open pause menu SHALL move to the new layout.

#### Scenario: Menu buttons
- **WHEN** the player presses Esc during a course
- **THEN** the course and its HUD stop, and PAUSED, RESUME, RESTART, QUIT and SOUND show

#### Scenario: Sound toggled while paused
- **WHEN** the player presses SOUND: ON in the pause menu
- **THEN** the button reads SOUND: OFF, the menu stays open, and RESUME continues the course from the same tick

#### Scenario: Restart
- **WHEN** the player presses RESTART while paused on Day 3 with a run score of 600
- **THEN** the Day 1 course intro shows, then a course starts with score 0, a full quiver, the starting horseshoes and a new run seed

#### Scenario: Restart records nothing
- **WHEN** the player restarts or quits a recordable run from the pause menu
- **THEN** no score entry is added, the saved best is unchanged and no run record is saved

#### Scenario: Quit
- **WHEN** the player presses QUIT while paused in a Bonus Range
- **THEN** the range and its HUD stop and the title screen shows

#### Scenario: Focus lost
- **WHEN** the window loses focus during a course
- **THEN** the pause menu opens, the course stops, and RESUME continues it from the same tick

#### Scenario: Page hidden in a range
- **WHEN** the page is hidden during a Bonus Range ride
- **THEN** the pause menu opens and the range's clock stops

#### Scenario: Focus lost on the range intro card
- **WHEN** the window loses focus while the Bonus Range's intro card shows
- **THEN** the pause menu doesn't open, and the card still waits for START or Enter

#### Scenario: Focus lost during the course intro
- **WHEN** the window loses focus while the course intro shows and it moves on to the course by itself
- **THEN** the course opens with the pause menu already showing and no tick played

#### Scenario: Second blur while paused
- **WHEN** the window loses focus while the pause menu is open
- **THEN** the menu stays open and nothing else changes

#### Scenario: Rotated mid-course
- **WHEN** the screen turns from portrait to landscape during a course
- **THEN** the pause menu opens in the landscape layout, and RESUME continues the course from the same tick

#### Scenario: Browser bar changes the height
- **WHEN** the portrait height changes from 778 to 700 during a course
- **THEN** the course moves to the new layout and keeps running, and the pause menu doesn't open

#### Scenario: Rotated on the range intro card
- **WHEN** the screen is rotated while the Bonus Range's intro card shows
- **THEN** the card moves to the new layout, the pause menu doesn't open, and the card still waits for START
