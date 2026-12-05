## ADDED Requirements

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
