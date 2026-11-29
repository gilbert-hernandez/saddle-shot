## MODIFIED Requirements

### Requirement: Ring targets
Every target on the run's course SHALL be a scorable circle: large and small target butts, pennants, swinging targets, cart-mounted targets and rider-carried targets. Still kinds SHALL be centered on their tile; moving kinds SHALL be centered where the special-targets rules put them on the current tick and rider distance. Each kind's radius, dead-center radius and value SHALL be taken from the rules configuration. The circle SHALL be divided into 10 rings of equal width, numbered 10 at the center down to 1 at the edge, and a ring's points SHALL be its number times the kind's value (1 for every kind except the pennant).

#### Scenario: Target center
- **WHEN** an arrow lands exactly at the center of a target's tile
- **THEN** it hits that target in ring 10

#### Scenario: Small target is smaller
- **WHEN** an arrow lands 13 px from the center of a small target and another lands 13 px from the center of a large target
- **THEN** the first misses and the second hits

#### Scenario: Butts are worth their ring
- **WHEN** an arrow fired at Trot with the crowd at ×1 lands in ring 7 of a large butt
- **THEN** its base is 7

### Requirement: Misses
An arrow that lands outside every target, including off the playfield, SHALL score nothing and report no hit. Whether an arrow is on a target SHALL be decided with every target where it is on the tick the arrow lands, including moving targets far from their written row. An arrow SHALL hit at most one target; if it is on two, the one whose center is nearer SHALL count, and on a tie the first in course order (by written row, then column).

#### Scenario: Just outside
- **WHEN** an arrow lands just over 16 px from the center of a large target with no other target near
- **THEN** no hit is reported and the score is unchanged

#### Scenario: Off the playfield
- **WHEN** an arrow lands off the playfield
- **THEN** no hit is reported

#### Scenario: Moving target beside a still one
- **WHEN** an arrow lands where a cart target's circle and a still butt's circle overlap, nearer the cart's center on that tick
- **THEN** it hits the cart target

### Requirement: Missed targets
A target with no hits SHALL be reported as missed, exactly once, on the first tick the rider's distance passes its miss distance: the configured number of rows beyond the target's center for still kinds, beyond the far end of its swing or its cart stretch for swinging and cart targets, and the distance at which a carrier's center is that many rows behind the rider for rider-carried targets. A target that has been hit SHALL never be reported as missed. The miss distance SHALL be large enough, given the configured ranges, speeds, wobble, radii and respawn distance, that no arrow can hit a target after it is reported missed, including arrows already in flight, shots taken after a crash puts the rider back, and targets that move. Misses SHALL be checked only while the rider moves: not during a crash and not after the run is over. Once a run is finished and no arrows are left in flight, every target on the course that is neither hit nor reported missed SHALL be reported missed on that tick, in course order, so that every target of a finished course ends up hit or missed.

#### Scenario: Passed unhit
- **WHEN** the rider rides past a target without hitting it
- **THEN** one miss is reported for it when the rider is the miss distance beyond its center

#### Scenario: Hit targets are not missed
- **WHEN** a target is hit once and the rider rides on past it
- **THEN** no miss is reported for it

#### Scenario: Reported once across a crash
- **WHEN** a target is reported missed, the rider crashes and respawns behind the miss line, and rides past it again
- **THEN** no second miss is reported for it

#### Scenario: Out of reach once missed
- **WHEN** the rules configuration is checked
- **THEN** the miss distance exceeds both the farthest a shot can land behind its target center after a respawn and the farthest the rider can travel while an arrow that hits that target is still in flight

#### Scenario: Targets near the finish
- **WHEN** a course is finished while some targets in its last segment are neither hit nor past their miss distance, and no arrow is in flight
- **THEN** each of them is reported missed once on the finish tick, and every target on the course is now hit or missed

#### Scenario: Arrow in flight at the finish
- **WHEN** a course is finished while an arrow that will hit a target in the last segment is still in flight
- **THEN** that target is hit, not missed, and the remaining unhit targets are reported missed on the tick the arrow lands

#### Scenario: Moving targets out of reach once missed
- **WHEN** the rules configuration is checked for swinging, cart and rider-carried targets
- **THEN** for each, no shot fired after its miss distance, or still in flight at it, can land within its radius, including after a respawn
