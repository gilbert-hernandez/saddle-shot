## MODIFIED Requirements

### Requirement: Arrows, marks and popups
Arrows in flight SHALL be drawn at the engine's arrow positions, facing their side, with a small drawn arc that peaks mid-flight. Each `arrowLanded` SHALL leave a stuck-arrow mark and each `targetHit` a hit mark at the landing spot in place of it. The most recent marks SHALL be kept up to a configured limit, oldest reused first. Each `targetHit` SHALL float its points, and `DEAD CENTER` when it applies, above the target for a short time. Each `penaltyHit` SHALL float the points lost, as `-N` in a warning color, above the penalty object. Each `volleyReady` SHALL play the Royal Volley flourish over the rider and float `ROYAL VOLLEY!`. Targets the engine reports missed SHALL be dimmed, and collected pickups SHALL disappear.

#### Scenario: Hit mark replaces stuck mark
- **WHEN** an arrow lands on a target
- **THEN** a hit mark shows at the landing spot, no stuck-arrow mark shows there, and the points float above the target

#### Scenario: Marks scroll away
- **WHEN** the rider rides on after an arrow lands in the grass
- **THEN** the stuck-arrow mark moves down with the ground and leaves the screen

#### Scenario: Penalty popup
- **WHEN** an arrow lands on a spectator and the engine reports 20 points lost
- **THEN** `-20` floats above the spectator and a stuck-arrow mark shows at the landing spot

#### Scenario: Volley flourish
- **WHEN** the engine reports `volleyReady`
- **THEN** the Royal Volley flourish plays over the rider and `ROYAL VOLLEY!` floats up
