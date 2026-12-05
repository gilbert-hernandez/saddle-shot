## MODIFIED Requirements

### Requirement: Everything from the asset manifest
Trail, verges, scenery, grass, rider, the rider's shadow, obstacles, targets, penalty objects, pickups, arrows in flight, stuck-arrow marks, hit marks, impact effects, the draw meter and the aim marker SHALL be drawn with manifest assets by key, so placeholders show where art is missing and art replaces them without code changes. Only the aim marker's wobble ring MAY be drawn with code.

#### Scenario: Every course object kind
- **WHEN** a course is built with every object kind in the legend
- **THEN** each kind is drawn with its own manifest asset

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

## ADDED Requirements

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
