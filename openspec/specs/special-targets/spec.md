# special-targets Specification

## Purpose
Targets beyond the still ring butt: pennants worth more per ring, and swinging, cart-mounted and rider-carried targets that move by pure functions of the tick and the rider's distance, scored where they are at the moment of impact, all as deterministic engine rules.

## Requirements

### Requirement: Pennant targets
A pennant SHALL be a still target, smaller than a small butt, centered on its tile, scored with the same 10 rings and dead-center bonus as every target. Each ring SHALL score its ring number times the pennant's value from the rules configuration (2 by default) before the pace and crowd multipliers. The dead-center bonus SHALL NOT be multiplied by the value.

#### Scenario: Pennant ring 10
- **WHEN** an arrow fired at Trot with the crowd at ×1 lands in ring 10 of a pennant, outside the dead-center radius
- **THEN** it scores 20

#### Scenario: Pennant dead center at Gallop
- **WHEN** an arrow fired at Gallop with the crowd at ×1 lands dead center on a pennant
- **THEN** its base is 25 (20 plus the 5 bonus) and it scores 50

#### Scenario: Pennant is small
- **WHEN** an arrow lands 9 px from a pennant's center with no other target near
- **THEN** no hit is reported

### Requirement: Swinging targets
A swinging target SHALL move along the course, toward and away from the rider, around the center of its tile, by at most the configured amplitude, repeating every configured period of ticks. Its position SHALL depend only on the tick and its phase, which the course builder draws from the course's generator. The motion SHALL use integer math only, from a fixed table, and SHALL NOT use floating-point trigonometry.

#### Scenario: One full period
- **WHEN** a swinging target's center is computed for every tick over one period
- **THEN** it never moves sideways, never moves more than the amplitude from its tile center, reaches both ends, and is back where it started after exactly one period

#### Scenario: Phases differ
- **WHEN** two swinging targets in one course have different phases
- **THEN** their offsets from their tile centers differ on at least one tick

#### Scenario: Keeps moving during a crash
- **WHEN** the rider is frozen in a crash
- **THEN** a swinging target's center still changes from tick to tick

### Requirement: Cart-mounted targets
A cart-mounted target SHALL be two rows long and SHALL roll back and forth along its verge column at a steady configured speed, the configured number of rows either way from where it is written, turning at each end. Its position SHALL depend only on the tick and its phase, which the course builder draws from the course's generator. It SHALL never leave its column.

#### Scenario: Stays on its stretch
- **WHEN** a cart target's center is computed for every tick over one full cycle
- **THEN** it stays in its column, within the configured travel of its written position, reaches both ends, and moves the same distance each tick except where it turns

#### Scenario: Same tick, same place
- **WHEN** a cart target's center is computed twice for the same course and tick
- **THEN** both positions are identical

### Requirement: Rider-carried targets
A rider-carried target SHALL be a rival rider on a verge carrying a target. While the rider is farther than the configured ride distance from the carrier's written row, the carrier SHALL wait at a fixed point that distance's fraction short of its row. From then on it SHALL ride up its verge column, covering the configured fraction of the ground the rider covers, so the gap between them shrinks more slowly than the rider's own forward speed, and the rider meets it at its written row and passes it. Its position SHALL depend only on the course and the rider's distance. It SHALL never crash the rider and SHALL appear only on days whose allowed kinds include it, Day 5 and later by default.

#### Scenario: Waiting
- **WHEN** the rider is more than the ride distance short of a carrier's row
- **THEN** the carrier's center is the same for every such distance

#### Scenario: Meeting
- **WHEN** the rider's distance reaches the carrier's written row
- **THEN** the carrier is level with its written row

#### Scenario: Passed
- **WHEN** the rider rides on past the meeting row
- **THEN** the carrier keeps moving forward, more slowly than the rider, and falls behind

#### Scenario: Harmless
- **WHEN** the rider rides straight past a carrier in the nearest trail lane
- **THEN** no crash is reported

### Requirement: Scored at the moment of impact
An arrow that lands while a moving target is in reach SHALL be scored by its offset from the target's center where the target is on the tick the arrow lands, using the same rings, dead-center bonus, pace and crowd rules as a still target. The `targetHit` offset SHALL be from that center, so the hit mark can be drawn on the moving target. Two runs with the same seed and inputs SHALL hit the same moving targets in the same rings.

#### Scenario: Leading a swinging target
- **WHEN** an arrow lands on the tick a swinging target's center is at the landing spot, at a moment when the target is at the far end of its swing from its tile center
- **THEN** it scores ring 10 even though the spot is not the tile center

#### Scenario: Aiming where it was
- **WHEN** an arrow lands at a cart target's center from when it was released, and the cart has moved more than its radius since
- **THEN** no hit is reported for that cart

#### Scenario: Carrier hit
- **WHEN** an arrow lands 3 px from a carrier's center on the tick it lands
- **THEN** it hits the carried target in the same ring a still small target would give for 3 px, with an offset of 3 px

#### Scenario: Replay
- **WHEN** a course with every special target is run twice with the same seed and inputs
- **THEN** both runs report identical `targetHit` events and end with the same score
