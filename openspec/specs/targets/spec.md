# targets Specification

## Purpose
Scoring arrows by where they land on targets: ring targets on the verges, 10 rings plus a dead-center bonus, the pace multiplier, missed targets and the run's running score, all as deterministic engine rules.

## Requirements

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

### Requirement: Distance scoring
An arrow that lands on a target SHALL score the points of the ring it lands in: 10 for the inner ring down to 1 for the outer ring. A landing exactly on the line between two rings SHALL score the higher ring, and a landing exactly on the outer edge SHALL score 1. A landing within the configured dead-center radius SHALL add the configured dead-center bonus. Distances SHALL be compared in integers, without rounding.

#### Scenario: Ring boundaries
- **WHEN** arrows land on a large target (16 px radius, so ring lines every 1.6 px) at 0 px, 1 px, 2 px, exactly 8 px, 1 sub-pixel over 8 px, 15 px and exactly 16 px from its center
- **THEN** they score rings 10, 10, 9, 6, 5, 1 and 1

#### Scenario: Dead center
- **WHEN** an arrow lands inside the dead-center radius
- **THEN** it scores 10 plus the dead-center bonus and is reported as dead center

#### Scenario: Ring 10 outside the core
- **WHEN** an arrow lands in ring 10 but outside the dead-center radius
- **THEN** it scores 10 with no bonus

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

### Requirement: Several hits per target
A target SHALL accept any number of hits, and each SHALL score. Each hit SHALL report the target's kind and tile, the ring, whether it was dead center, the points before and after the pace multiplier, where it landed and its offset from the target's center, so the hit mark can stay where it landed.

#### Scenario: Two arrows in one target
- **WHEN** two arrows land on the same target in rings 7 and 9 at Trot
- **THEN** two hits are reported with offsets matching their landing spots and the score rises by 16

### Requirement: Pace multiplier
A hit's points SHALL be its ring points plus any dead-center bonus, multiplied by the multiplier for the pace the rider was at when the arrow was released and rounded down, then multiplied by the crowd multiplier at the moment the arrow was released. The pace multipliers SHALL come from the rules configuration and start at ×1 for Trot, ×1.5 for Canter and ×2 for Gallop. Changing pace or crowd level while the arrow is in flight SHALL NOT change its points.

#### Scenario: Gallop doubles
- **WHEN** an arrow fired at Gallop with the crowd at ×1 lands in ring 8
- **THEN** it scores 16

#### Scenario: Canter rounds down
- **WHEN** an arrow fired at Canter with the crowd at ×1 lands in ring 5
- **THEN** it scores 7

#### Scenario: Pace changed in flight
- **WHEN** an arrow is fired at Trot and the rider spurs to Canter before it lands in ring 6
- **THEN** it scores 6

#### Scenario: Crowd multiplies after pace
- **WHEN** an arrow fired at Canter with the crowd at ×3 lands in ring 5
- **THEN** it scores 21

#### Scenario: Crowd changed in flight
- **WHEN** an arrow is fired with the crowd at ×2 and another arrow's hit raises the crowd to ×3 before it lands in ring 9 at Trot
- **THEN** it scores 18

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

### Requirement: Running score
The run state SHALL hold the run's score, starting at 0, rising by each hit's points and falling by each penalty object hit's cost, never below 0, and the targets hit and missed so far. Arrows that land during a crash or after the run is over SHALL still score and still cost. The same seed and inputs SHALL always give the same score.

#### Scenario: Score starts at zero
- **WHEN** a run is created
- **THEN** its score is 0 and no targets are hit or missed

#### Scenario: Arrow lands during a crash
- **WHEN** an arrow is fired at a target and the rider crashes before it lands
- **THEN** the hit is still reported and scored

#### Scenario: Replay gives the same score
- **WHEN** the same seed and inputs are run twice
- **THEN** both runs end with the same score and the same targets hit and missed

#### Scenario: Score never negative
- **WHEN** the score is 0 and an arrow lands on a penalty object
- **THEN** the score stays 0
