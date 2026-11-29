# bow Specification

## Purpose
The bow: how the rider draws, releases and cancels a shot on either side, how far and where arrows fly and land, the seeded wobble from overholding, reload, the quiver and arrow bundle pickups. All of it is engine rules, so runs replay exactly.

## Requirements

### Requirement: Draw and release
Holding exactly one draw bit while the bow is ready SHALL start a draw on that side, provided the quiver is not empty, no crash is in progress and the run is not over. Draw strength SHALL rise by one each tick the bit stays held, up to a configured full draw. Letting go of the drawing side's bit SHALL fire one arrow toward that side if the draw lasted at least a configured minimum, or three arrows for one from the quiver while a Royal Volley is ready, and SHALL cancel the draw without using an arrow otherwise. Each arrow fired SHALL remember the rider's pace and the crowd multiplier at release. While drawing, the other side's draw bit SHALL be ignored. Holding both draw bits while the bow is ready SHALL start nothing.

#### Scenario: Draw and fire
- **WHEN** Draw Right is held for 30 ticks and released, with arrows in the quiver and no Royal Volley ready
- **THEN** a draw starts on the right on the first tick, and on the release tick one arrow is fired to the right and the quiver drops by one

#### Scenario: Volley release
- **WHEN** Draw Right is held for 30 ticks and released with a Royal Volley ready
- **THEN** three arrows are fired to the right and the quiver drops by one

#### Scenario: Too short
- **WHEN** Draw Left is held for fewer ticks than the minimum draw and released
- **THEN** no arrow is fired, the quiver is unchanged and the draw is cancelled

#### Scenario: Both sides
- **WHEN** Draw Left and Draw Right are pressed on the same tick while the bow is ready
- **THEN** no draw starts

#### Scenario: Other side while drawing
- **WHEN** Draw Left is held and Draw Right is pressed and released partway through the draw
- **THEN** the left draw continues unchanged and nothing fires until Draw Left is released

### Requirement: Range from draw strength
An arrow SHALL fly sideways from the rider's position at release toward its side, landing a sideways distance that rises with draw strength: the configured minimum range at the minimum draw, rising to the configured maximum range at full draw and staying there past it. Ranges SHALL be whole sub-pixels.

#### Scenario: Longer draw, longer range
- **WHEN** two otherwise identical shots are fired, one at half draw and one at full draw
- **THEN** the full-draw arrow lands farther from the rider sideways, at the maximum range

#### Scenario: Past full draw
- **WHEN** a shot is held well past full draw
- **THEN** its range before wobble is the maximum range

### Requirement: Forward drift
An arrow SHALL keep the rider's forward speed at the moment of release for its whole flight, so it lands ahead of the point it was fired from by that speed times its flight time. Its flight time SHALL depend only on its sideways distance.

#### Scenario: Faster horse, more lead
- **WHEN** the same full-draw shot is fired once at Trot and once at Gallop
- **THEN** both land the same sideways distance away after the same number of ticks, and the Gallop arrow lands farther ahead

#### Scenario: Pace change after release
- **WHEN** the rider spurs to Gallop while an arrow fired at Trot is in flight
- **THEN** the arrow still lands where a Trot arrow would

### Requirement: Wobble
Holding a draw past full draw SHALL make the aim wobble by an amount that grows with the extra ticks held, up to a configured cap. At release, the landing spot SHALL be shifted sideways and forward by amounts within that wobble, drawn from the run's seeded random numbers. A release at or before full draw SHALL land exactly at its range with no shift and SHALL NOT use any random numbers.

#### Scenario: Overheld shots replay
- **WHEN** the same run with a shot held 30 ticks past full draw is played twice
- **THEN** the arrow lands at the same spot both times

#### Scenario: Wobble bounded
- **WHEN** shots held past full draw are fired across many seeds
- **THEN** every landing spot is within the wobble cap of the spot it would have had with no wobble, and not all of them are at that spot

#### Scenario: Clean release
- **WHEN** a shot is released at full draw
- **THEN** it lands exactly at the maximum range and the run's random state is unchanged

### Requirement: Reload
After an arrow is fired, a configured reload time SHALL pass before another draw can start. A draw bit held through the reload SHALL start a draw on the first tick the bow is ready.

#### Scenario: Press during reload
- **WHEN** a draw bit is pressed and released within the reload time after a shot
- **THEN** no draw starts and nothing fires

#### Scenario: Held through reload
- **WHEN** Draw Left is held from the tick after a shot until past the reload time
- **THEN** a draw starts on the first tick after the reload ends

### Requirement: Quiver
A run SHALL start with a full quiver of 12 arrows, and the quiver SHALL never hold more than 12. Each arrow fired SHALL use one. With an empty quiver a draw SHALL NOT start, and pressing a draw bit SHALL report a dry draw.

#### Scenario: Empty quiver
- **WHEN** all 12 arrows have been fired and Draw Right is pressed
- **THEN** no draw starts, nothing fires, and that tick reports a dry draw

### Requirement: Arrow bundle pickups
When the rider's box overlaps an arrow bundle and the quiver is not full, the bundle SHALL be collected: the quiver gains a configured number of arrows, capped at 12, and that bundle SHALL never be collected again in the run, even if a crash puts the rider back before it. With a full quiver the bundle SHALL be left uncollected. Bundles SHALL be collectable on the ground or in the air, but not during a crash.

#### Scenario: Pick up a bundle
- **WHEN** the rider with 3 arrows rides over a bundle
- **THEN** the quiver rises by the bundle size and the tick reports the pickup

#### Scenario: Capped
- **WHEN** the rider with 10 arrows rides over a bundle
- **THEN** the quiver becomes 12

#### Scenario: Collected once
- **WHEN** the rider collects a bundle, then crashes and respawns behind it, and rides over its tile again
- **THEN** the quiver doesn't change the second time

#### Scenario: Full quiver
- **WHEN** the rider with 12 arrows rides over a bundle, fires an arrow and respawns before the bundle after a crash
- **THEN** the bundle can still be collected

### Requirement: Arrows land
An arrow SHALL stay in flight for its flight time and then land, leaving the state and reporting where it landed in course coordinates and whether that spot is off the playfield. Only the landing spot SHALL count: arrows pass over everything in flight. Several arrows MAY be in flight at once. Each arrow SHALL remember the pace the rider was at when it was released, and its landing SHALL be checked against the course's targets and scored as the targets capability describes.

#### Scenario: Landing reported
- **WHEN** an arrow is fired
- **THEN** after its flight time exactly one landing is reported for it, at its range and drift, and it is no longer in flight

#### Scenario: Off the playfield
- **WHEN** a full-draw arrow is fired left from the left edge of the trail
- **THEN** its landing is reported as off the playfield

#### Scenario: Pace remembered
- **WHEN** an arrow is fired at Gallop and the rider reins to Canter before it lands
- **THEN** the arrow is still scored as fired at Gallop

### Requirement: Bow during crashes and after the run
A crash SHALL cancel a draw in progress without using an arrow. Reaching the finish line SHALL also cancel a draw in progress without using an arrow. Arrows already in flight SHALL keep flying and land during a crash, after the run is over and after the run is finished. No draw SHALL start during a crash, once the run is over or once the run is finished.

#### Scenario: Crash while drawing
- **WHEN** the rider crashes while drawing with 5 arrows
- **THEN** the draw ends, the quiver stays at 5 and nothing fires when the bit is released

#### Scenario: Arrow lands during a crash
- **WHEN** the rider crashes one tick after firing
- **THEN** the arrow still lands where it would have, during the crash

#### Scenario: Drawing at the finish
- **WHEN** the rider reaches the finish line while drawing with 5 arrows
- **THEN** the draw ends, the quiver stays at 5 and nothing fires when the bit is released

#### Scenario: No draw after the finish
- **WHEN** a draw bit is pressed on a finished run
- **THEN** no draw starts and no `dryDraw` is reported

### Requirement: Aim prediction
For a draw in progress, the engine SHALL be able to report where a release with the rider's current position, forward speed and draw strength would land before any wobble, and the current wobble amount. The predicted spot SHALL equal the landing spot of an arrow released with those values and no wobble, in whole sub-pixels. Reporting it SHALL NOT change the run state or use any random numbers. With no draw in progress there SHALL be no prediction.

#### Scenario: Prediction matches a clean release
- **WHEN** a draw at or before full draw is in progress and the prediction is read for the rider's position, speed and draw on the release tick
- **THEN** the arrow fired on that tick lands exactly at the predicted spot

#### Scenario: Prediction leaves the run alone
- **WHEN** the same run is played twice, once reading the prediction every tick and once never reading it
- **THEN** both runs end with the same state fingerprint

#### Scenario: Wobble reported
- **WHEN** a draw is held past full draw
- **THEN** the prediction reports a wobble amount equal to the bow's wobble for that draw, and every possible landing is within that amount of the predicted spot, sideways and forward

#### Scenario: Idle bow
- **WHEN** no draw is in progress
- **THEN** there is no prediction
