## MODIFIED Requirements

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
