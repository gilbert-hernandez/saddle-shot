# course-view Specification

## Purpose
How a course is drawn from the engine's state and events: the camera and where the rider sits on screen, the rider's animation, course objects, arrows and marks, and the draw and aim indicators. The view only reads the engine, so replays stay exact.

## Requirements

### Requirement: View reads the engine only
The course view SHALL be drawn from the engine's state and the events of each tick. It SHALL NOT change the run state, and nothing it does SHALL affect what the engine computes. Same seed and inputs SHALL give the same run whether or not the view is drawn.

#### Scenario: Drawn and headless runs agree
- **WHEN** a recorded input sequence is played in a browser course and in Node with the same seed
- **THEN** both end with the same state fingerprint

### Requirement: Everything from the asset manifest
Trail, verges, grass, rider, obstacles, targets, penalty objects, pickups, arrows in flight, stuck-arrow marks, hit marks, the draw meter and the aim marker SHALL be drawn with manifest assets by key, so placeholders show where art is missing and art replaces them without code changes. Only the aim marker's wobble ring MAY be drawn with code.

#### Scenario: Every course object kind
- **WHEN** a course is built with every object kind in the legend
- **THEN** each kind is drawn with its own manifest asset

### Requirement: Scrolling camera
The view SHALL scroll with the engine's distance so that course objects, marks and popups move down the screen exactly as far as the rider moves forward. The camera SHALL keep the rider in the lower third of the playfield, at a configured height per pace. Faster paces SHALL sit lower to show more of the course ahead. The camera SHALL ease from one height to the next when the pace changes. It SHALL NOT move with the rider's jump height, and it SHALL move only by whole pixels.

#### Scenario: Objects move with distance
- **WHEN** the engine's distance grows by 64 px
- **THEN** every course object on screen is drawn 64 px lower than before, apart from the camera's ease if the pace just changed

#### Scenario: Rider in the lower third
- **WHEN** the rider rides at Trot, then Canter, then Gallop, waiting each time for the camera to settle
- **THEN** the rider stays within the bottom third of the playfield every time, and sits lower at each faster pace

#### Scenario: Jump doesn't move the camera
- **WHEN** the rider jumps at a steady pace
- **THEN** the rider is drawn higher and larger during the air time and the ground keeps scrolling at the same rate

### Requirement: Rider animation from state
The rider SHALL be drawn from the engine's rider and bow state: the strip for its pace (Trot, Canter or Gallop) at a configured frame rate per pace while riding, the jump strip while in the air, the draw strip for the drawing side (its frame following draw strength) while drawing, the shoot strip for that side briefly after a `fired` event, and the crash strip during a crash. While invulnerable after a respawn the rider SHALL blink.

#### Scenario: Pace strips
- **WHEN** the rider spurs from Trot to Canter to Gallop
- **THEN** the trot, canter and gallop strips play in turn

#### Scenario: Draw and shoot
- **WHEN** the player holds K to full draw and releases
- **THEN** the right draw strip shows its last frame at full draw, then the right shoot strip plays, then the pace strip returns

#### Scenario: Crash wins
- **WHEN** the rider crashes while drawing
- **THEN** the crash strip plays and the draw strip is no longer shown

### Requirement: Draw indicator
While a draw is in progress and the rider isn't crashing, a draw meter above the rider SHALL show draw strength, full at full draw, and SHALL shake by an amount that grows with the wobble. It SHALL be hidden otherwise.

#### Scenario: Meter fills then shakes
- **WHEN** J is held from the start of a draw to well past full draw
- **THEN** the meter fills over the draw, is full at full draw, and shakes once the aim wobbles

### Requirement: Aim marker
While a draw is in progress and the rider isn't crashing, an aim marker SHALL be drawn at the landing spot the bow's aim prediction gives for releasing now, moving with the course like a landed arrow would. When the aim wobbles, a ring around the marker SHALL show the wobble amount. The marker SHALL be hidden when no draw is in progress, and a marker off the playfield SHALL be drawn clamped to its edge.

#### Scenario: Marker shows the landing
- **WHEN** the player holds K to full draw at Canter and releases on a tick where the marker is on screen
- **THEN** the arrow's stuck-arrow or hit mark appears within one tick of the rider's movement (a few pixels) of where the marker was drawn on the last frame before the release

#### Scenario: Faster pace, marker farther ahead
- **WHEN** the same full draw is held once at Trot and once at Gallop
- **THEN** the marker is the same distance sideways from the rider both times and farther ahead at Gallop

#### Scenario: Wobble ring
- **WHEN** a draw is held past full draw
- **THEN** a ring appears around the marker and grows with the wobble, up to the wobble cap

### Requirement: Arrows, marks and popups
Arrows in flight SHALL be drawn at the engine's arrow positions, facing their side, with a small drawn arc that peaks mid-flight. Each `arrowLanded` SHALL leave a stuck-arrow mark and each `targetHit` a hit mark at the landing spot in place of it. A hit mark on a moving target SHALL stay at its offset from the target's center and move with the target. The most recent marks SHALL be kept up to a configured limit, oldest reused first. Each `targetHit` SHALL float, for a short time above where the target was on the landing tick: its points as `+<points>`; under that `RING <ring>`, followed by ` ×<crowd>` when the arrow was fired at a crowd multiplier above 1; and under that `DEAD CENTER` when it applies. Each `penaltyHit` SHALL float the points lost, as `-N` in a warning color, above the penalty object. Each `volleyReady` SHALL play the Royal Volley flourish over the rider and float `ROYAL VOLLEY!`. Targets the engine reports missed SHALL be dimmed, and collected pickups SHALL disappear.

#### Scenario: Hit mark replaces stuck mark
- **WHEN** an arrow lands on a target
- **THEN** a hit mark shows at the landing spot, no stuck-arrow mark shows there, and the points float above the target

#### Scenario: Ring and multiplier
- **WHEN** an arrow fired at crowd ×3 hits ring 8 and the engine reports 36 points
- **THEN** `+36` floats above the target with `RING 8 ×3` under it

#### Scenario: No multiplier at ×1
- **WHEN** an arrow fired at crowd ×1 hits ring 6 at Trot
- **THEN** `+6` floats above the target with `RING 6` under it and no multiplier

#### Scenario: Dead center popup
- **WHEN** an arrow fired at crowd ×2 hits ring 10 dead center
- **THEN** the popup shows the engine's points, `RING 10 ×2` and `DEAD CENTER`, in the dead-center color

#### Scenario: Marks scroll away
- **WHEN** the rider rides on after an arrow lands in the grass
- **THEN** the stuck-arrow mark moves down with the ground and leaves the screen

#### Scenario: Penalty popup
- **WHEN** an arrow lands on a spectator and the engine reports 20 points lost
- **THEN** `-20` floats above the spectator and a stuck-arrow mark shows at the landing spot

#### Scenario: Volley flourish
- **WHEN** the engine reports `volleyReady`
- **THEN** the Royal Volley flourish plays over the rider and `ROYAL VOLLEY!` floats up

#### Scenario: Hit mark rides the cart
- **WHEN** an arrow hits a cart-mounted target and the cart rolls on
- **THEN** the hit mark moves with the cart, at the same offset from its center

### Requirement: Finish line
The view SHALL draw a finish banner across the trail at the course's finish line, with a manifest asset, scrolling with the course like any other object. Once the run is finished the rider SHALL be drawn with its pace strip stopped, at the finish line.

#### Scenario: Finish comes into view
- **WHEN** the rider is within a screen's height of the finish line
- **THEN** the finish banner is visible across the whole trail at the finish line's position

#### Scenario: Rider at the finish
- **WHEN** the run is finished
- **THEN** the rider and the ground stop moving and the rider sits on the finish line

### Requirement: Special targets on screen
Pennants, swinging targets and cart-mounted targets SHALL be drawn with their manifest art, and a rider-carried target SHALL be drawn as a rival rider with a small target butt on it. Every moving target SHALL be drawn each frame where the engine puts it for the state's tick and rider distance, using the same position functions the engine scores with. Missed special targets SHALL be dimmed like other targets.

#### Scenario: Swinging target moves
- **WHEN** a swinging target is on screen for a second while the game runs
- **THEN** it is drawn at more than one position along the course and never off its tile by more than the amplitude

#### Scenario: Carrier on screen
- **WHEN** the rider approaches a rider-carried target on Day 5
- **THEN** a rival rider with a target is drawn on the verge, riding up it, and the rider passes it without crashing
