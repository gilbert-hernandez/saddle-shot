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
Trail, verges, scenery, grass, rider, the rider's shadow, obstacles, targets, penalty objects, pickups, arrows in flight, stuck-arrow marks, hit marks, impact effects, the draw meter and the aim marker SHALL be drawn with manifest assets by key, so placeholders show where art is missing and art replaces them without code changes. Only the aim marker's wobble ring MAY be drawn with code.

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
The rider SHALL be drawn from the engine's rider and bow state: the strip for its pace (Trot, Canter or Gallop) at a configured frame rate per pace while riding, the jump strip while in the air, the draw strip for the drawing side (its frame following draw strength) while drawing, the shoot strip for that side briefly after a `fired` event, and the crash strip during a crash. While invulnerable after a respawn the rider SHALL blink. A shadow SHALL be drawn under the rider on the ground: during a jump it SHALL stay at ground level and keep its size while the rider is drawn higher and larger, and it SHALL blink with the rider.

#### Scenario: Pace strips
- **WHEN** the rider spurs from Trot to Canter to Gallop
- **THEN** the trot, canter and gallop strips play in turn

#### Scenario: Draw and shoot
- **WHEN** the player holds K to full draw and releases
- **THEN** the right draw strip shows its last frame at full draw, then the right shoot strip plays, then the pace strip returns

#### Scenario: Crash wins
- **WHEN** the rider crashes while drawing
- **THEN** the crash strip plays and the draw strip is no longer shown

#### Scenario: Shadow stays on the ground
- **WHEN** the rider jumps
- **THEN** the rider is drawn above its shadow during the air time, and the shadow keeps its ground position and size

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

### Requirement: Animated course objects
Every course object whose manifest asset has more than one frame SHALL animate from its strip. Squires, chickens, pigs, rivals (including a rival carrying a target), spectators and heralds SHALL loop their strips at a configured frame rate per kind. A cart's wheels SHALL turn only while the cart moves (a target cart rolling along its verge; a cart obstacle stands still). A swinging target's frame SHALL follow its swing position for the state's tick, so the art and the scored position agree: its frames are spread evenly over one swing, each centered on its point (with 4 frames: the middle moving up the course, the far end, the middle moving back, the near end). Objects that run across the trail (chickens and pigs) SHALL be drawn mirrored when they run right-to-left. Verge objects drawn facing left (heralds) SHALL be drawn mirrored on the left-hand verge, so they face the trail from either side. Once the run is finished every looping strip SHALL stop on its current frame; a swinging target, which the engine keeps swinging, keeps following its swing. Animation SHALL NOT change any object's position.

#### Scenario: Characters animate
- **WHEN** a squire, a chicken and a spectator are on screen for a second while the game runs
- **THEN** each is drawn with more than one frame of its strip

#### Scenario: Mirrored crossing
- **WHEN** one chicken crosses left-to-right and another right-to-left
- **THEN** the first is drawn as the art is and the second mirrored

#### Scenario: Swing frame follows the swing
- **WHEN** a swinging target is at the same point of its swing on two ticks
- **THEN** it is drawn with the same frame on both

#### Scenario: Swing frames centered on the swing
- **WHEN** a swinging target with 4 frames is at the middle of its swing moving up the course, then at its far end
- **THEN** it shows frame 1, then frame 2

#### Scenario: Heralds face the trail
- **WHEN** a herald stands on the left-hand verge and another on the right
- **THEN** the left one is drawn mirrored and the right one as the art is

#### Scenario: Stopped at the finish
- **WHEN** the run is finished
- **THEN** no looping object strip (characters, a target cart) advances any more

### Requirement: Impact effects
The view SHALL play effects once from engine events: a straw puff where an arrow hits a target, a dead-center flash in place of the puff on a dead-center hit, and a mud splash at the rider when the rider enters mud. Effects SHALL sit in world space, scroll with the course, ride with a moving target they hit, and disappear when their strip ends. Effects SHALL come only from events, so a replay shows the same effects as the run.

#### Scenario: Hit puff
- **WHEN** an arrow hits ring 6 of a target
- **THEN** a straw puff plays once at the landing spot and no dead-center flash plays

#### Scenario: Dead center
- **WHEN** an arrow hits a target dead center
- **THEN** the dead-center flash plays at the landing spot and no straw puff plays

#### Scenario: Mud splash
- **WHEN** the rider rides onto a mud patch
- **THEN** a mud splash plays once at the rider

### Requirement: Scenery and tile variants
The ground SHALL be drawn from the day's scenery: the trail, a verge edge tile on each side of it, and the day's scenery tiles in the outer verge columns, with grass between the scenery and the verge edge. Each scenery SHALL configure what each of its columns shows, counted from the edge of the screen in: the tile, the variants it may pick from, and for an edge piece the side of the course it is drawn for. The two sides SHALL match, with an edge piece mirrored on the side it isn't drawn for. By default the lists show grass then the barrier; the village the thatched eaves then the lane with its fence; the castle the curtain wall then flagstones and gravel. A Bonus Range SHALL use the scenery of the day it follows. Every tile with several variants SHALL show one picked by its column and world row, so the same spot always shows the same variant, neighboring tiles vary, and the ground lines up with the course rows as it scrolls. A rotation SHALL NOT change which variant a tile shows.

#### Scenario: Day scenery
- **WHEN** Day 1 and Day 5 courses are shown
- **THEN** Day 1's scenery columns show grass at the edge of the screen and the lists barrier inside, and Day 5's show the castle wall at the edge of the screen and only flagstones or gravel inside

#### Scenario: Edge pieces face the course
- **WHEN** a Day 5 course is shown
- **THEN** the castle wall on the left is drawn as the art is and the one on the right mirrored

#### Scenario: Missing variants
- **WHEN** a scenery column's configured variants aren't in its texture (a placeholder has only one frame)
- **THEN** it shows the texture's first frame

#### Scenario: Stable variants
- **WHEN** the same course row is drawn twice, once scrolled in from below the screen and once after a rotation
- **THEN** every tile in it shows the same variant both times

#### Scenario: Variants vary
- **WHEN** a screen of trail is drawn
- **THEN** it shows more than one trail variant

### Requirement: Screen shake on a crash
When the engine reports `crashed`, the course view's camera SHALL shake for a short configured time and strength, then settle back where the scrolling camera puts it. The HUD SHALL NOT shake. The shake SHALL be drawing only: it SHALL NOT change the engine state, the inputs recorded or any score.

#### Scenario: Crash shakes the course
- **WHEN** the rider rides into a hay bale and crashes
- **THEN** the course view shakes for the configured time and the HUD stays still

#### Scenario: Shake settles
- **WHEN** the configured shake time has passed after a crash
- **THEN** the camera is back at the position the scrolling camera gives for the rider's pace

### Requirement: Hit-stop on a dead-center hit
When the engine reports a `targetHit` that is dead center, the ride SHALL hold its engine ticks for a short configured time, then carry on from the same tick. No tick SHALL be skipped: the held ticks run afterwards as ordinary ticks, so the run's ticks, recorded inputs, events and score are the same as without the hold. Inputs held during the hold SHALL apply from the first tick after it. A pause opened during a hold SHALL keep the hold's remaining time for after the pause. A hit-stop SHALL apply in Bonus Ranges too, where held time SHALL NOT count against the range's time limit, which counts ticks.

#### Scenario: Ride holds briefly
- **WHEN** an arrow lands dead center
- **THEN** the engine tick stays the same for the configured hold time and then advances again

#### Scenario: Same run with or without the hold
- **WHEN** a ride with a dead-center hit is replayed from its recorded inputs
- **THEN** the replay gives the same final state and score as the ride

#### Scenario: Off-center hits don't hold
- **WHEN** an arrow hits ring 7
- **THEN** the engine ticks keep advancing without a hold

### Requirement: Arrow trails
Each arrow in flight SHALL be drawn with a short trail behind it along the path it has flown, fading from the arrow back. The trail SHALL be drawn from the arrow's own positions, SHALL never extend behind the point the arrow was fired from, and SHALL disappear when the arrow lands. Each arrow of a Royal Volley SHALL have its own trail.

#### Scenario: Trail behind a flying arrow
- **WHEN** an arrow has been in flight for several ticks
- **THEN** a fading trail is drawn behind it, on the side it came from

#### Scenario: Trail ends with the arrow
- **WHEN** the arrow lands
- **THEN** its trail is no longer drawn

### Requirement: Crowd cheer
When the engine reports a `crowdChanged` whose crowd multiplier is higher than before, every spectator in view SHALL play its cheer strip at a configured faster rate for a configured time, then go back to its normal rate. A meter change that leaves the multiplier the same, or lowers it, SHALL NOT start a cheer. The cheer SHALL be drawing only and SHALL come only from events, so a replay shows the same cheers.

#### Scenario: Level-up cheer
- **WHEN** an inner-ring hit raises the crowd multiplier from ×1 to ×2 with spectators on screen
- **THEN** those spectators cheer faster for the configured time, then return to their normal rate

#### Scenario: No cheer without a level-up
- **WHEN** an inner-ring hit raises the meter without changing the multiplier
- **THEN** the spectators keep their normal rate

### Requirement: Reduced motion
While the browser reports a preference for reduced motion, the view SHALL skip screen shakes and hit-stops, and SHALL read the preference again when it changes. Every other effect SHALL play as usual.

#### Scenario: Reduced motion on
- **WHEN** the browser prefers reduced motion and the rider crashes, then lands an arrow dead center
- **THEN** the camera doesn't shake and the engine ticks don't hold, and the impact effects and popups still play

#### Scenario: Preference changes mid-run
- **WHEN** the preference for reduced motion is turned off during a ride
- **THEN** the next crash shakes the course view
