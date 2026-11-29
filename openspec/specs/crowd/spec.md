# crowd Specification

## Purpose
The crowd that watches each run: a meter that inner-ring hits build and crashes and penalty-object hits drop, the ×1–×5 crowd multiplier it sets on arrows, the penalty objects that cost points, and the Royal Volley a full meter calls.

## Requirements

### Requirement: Crowd meter
Each run SHALL hold a crowd meter, an integer that starts at 0 and stays between 0 and a configured full value (12 by default). Each target hit in an inner ring, ring 5 or better by default, SHALL add one to the meter. A hit in an outer ring SHALL leave the meter unchanged. Hits SHALL be counted in landing order, so several arrows landing in one tick each count.

#### Scenario: Inner hits build the meter
- **WHEN** three arrows land in rings 10, 8 and 9 in a row
- **THEN** the meter rises from 0 to 3

#### Scenario: Outer hit leaves it
- **WHEN** the meter is 4 and an arrow lands in ring 7
- **THEN** the meter stays 4

#### Scenario: Capped at full
- **WHEN** the meter is full and another inner-ring hit lands
- **THEN** the meter stays full

### Requirement: Crowd multiplier
The meter SHALL set a crowd multiplier from ×1 to ×5 in configured steps: by default ×1 at 0–2, ×2 at 3–5, ×3 at 6–8, ×4 at 9–11 and ×5 at 12. The run SHALL record the highest multiplier it has reached.

#### Scenario: Steps
- **WHEN** the meter is 0, 2, 3, 8, 11 and 12
- **THEN** the multiplier is ×1, ×1, ×2, ×3, ×4 and ×5

#### Scenario: Peak is kept
- **WHEN** the multiplier reaches ×4 and the meter then drops to ×1
- **THEN** the run's peak multiplier is still ×4

### Requirement: Crowd drops
A crash and a penalty object hit SHALL each lower the meter by an amount from the rules configuration. The meter SHALL NOT go below 0. A missed target, including one reported at the end of a finished course, SHALL leave the meter unchanged.

#### Scenario: Miss
- **WHEN** the meter is 7 and a target is reported missed
- **THEN** the meter stays at 7 and no `crowdChanged` is reported

#### Scenario: Crash
- **WHEN** the meter is 7 and the rider crashes
- **THEN** the meter drops by the configured crash amount on the crash tick

#### Scenario: Floor
- **WHEN** the meter is 1 and the rider crashes
- **THEN** the meter is 0

### Requirement: Penalty objects
Spectators, heralds and royal banners on the verges SHALL be penalty objects, each with a hit circle centered on its tile and a radius, a points cost and a crowd drop per kind from the rules configuration. An arrow that lands inside a penalty object's circle and does not hit a target SHALL hit that penalty object: it SHALL lower the score by the kind's cost, but not below 0, and drop the meter by the kind's amount. If an arrow lands on several penalty objects, only the one whose center is nearest SHALL count. A penalty object SHALL accept any number of hits.

#### Scenario: Arrow in a spectator
- **WHEN** the score is 100 and an arrow lands on a spectator
- **THEN** the score drops by the spectator's cost and the meter by the spectator's drop

#### Scenario: Score floor
- **WHEN** the score is 5 and an arrow lands on a royal banner that costs more than 5
- **THEN** the score is 0 and the penalty reports 5 points lost

#### Scenario: Target wins
- **WHEN** an arrow lands inside both a target's rings and a penalty object's circle
- **THEN** it hits the target and no penalty is reported

### Requirement: Royal Volley
When the meter rises to full, a Royal Volley SHALL be called. While one is ready, the next release that fires SHALL fire three arrows for one arrow from the quiver: the aimed arrow, one landing a configured distance further along the course and one the same distance back, all with the same side, flight time, pace and crowd multiplier. Firing the volley SHALL clear it and set the meter to a configured value (6, ×3, by default). A ready volley SHALL stay ready through drops of the meter, a cancelled draw, a crash and an empty quiver, until it is fired. Reaching full again while a volley is ready SHALL NOT call another.

#### Scenario: Called at full
- **WHEN** an inner-ring hit raises the meter from one below full to full
- **THEN** a Royal Volley is ready and the tick reports it

#### Scenario: Three arrows for one
- **WHEN** a draw is released with a Royal Volley ready and 5 arrows in the quiver
- **THEN** three arrows are in flight, the quiver holds 4, the volley is no longer ready and the meter is at the configured after-volley value

#### Scenario: Spread
- **WHEN** a clean release with a Royal Volley ready would land at a spot
- **THEN** one arrow lands exactly there and the other two land the configured spread ahead of and behind it

#### Scenario: Survives a crash
- **WHEN** a Royal Volley is ready and the rider crashes before releasing
- **THEN** the volley is still ready and the next release fires three arrows

### Requirement: Crowd state is replayable
The crowd meter, the Royal Volley flag and the peak multiplier SHALL be part of the run state, use integers only, and follow from the seed and inputs alone. The same seed and inputs SHALL give the same crowd state, score and events.

#### Scenario: Same run twice
- **WHEN** the same seed and inputs that build the meter, hit a penalty object and fire a Royal Volley are run twice
- **THEN** both runs end with the same crowd state, score and fingerprint
