## MODIFIED Requirements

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
