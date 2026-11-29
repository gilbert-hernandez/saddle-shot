## ADDED Requirements

### Requirement: Special targets on screen
Pennants, swinging targets and cart-mounted targets SHALL be drawn with their manifest art, and a rider-carried target SHALL be drawn as a rival rider with a small target butt on it. Every moving target SHALL be drawn each frame where the engine puts it for the state's tick and rider distance, using the same position functions the engine scores with. Missed special targets SHALL be dimmed like other targets.

#### Scenario: Swinging target moves
- **WHEN** a swinging target is on screen for a second while the game runs
- **THEN** it is drawn at more than one position along the course and never off its tile by more than the amplitude

#### Scenario: Carrier on screen
- **WHEN** the rider approaches a rider-carried target on Day 5
- **THEN** a rival rider with a target is drawn on the verge, riding up it, and the rider passes it without crashing

## MODIFIED Requirements

### Requirement: Arrows, marks and popups
Arrows in flight SHALL be drawn at the engine's arrow positions, facing their side, with a small drawn arc that peaks mid-flight. Each `arrowLanded` SHALL leave a stuck-arrow mark and each `targetHit` a hit mark at the landing spot in place of it. A hit mark on a moving target SHALL stay at its offset from the target's center and move with the target. The most recent marks SHALL be kept up to a configured limit, oldest reused first. Each `targetHit` SHALL float its points, and `DEAD CENTER` when it applies, above where the target was on the landing tick for a short time. Each `penaltyHit` SHALL float the points lost, as `-N` in a warning color, above the penalty object. Each `volleyReady` SHALL play the Royal Volley flourish over the rider and float `ROYAL VOLLEY!`. Targets the engine reports missed SHALL be dimmed, and collected pickups SHALL disappear.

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

#### Scenario: Hit mark rides the cart
- **WHEN** an arrow hits a cart-mounted target and the cart rolls on
- **THEN** the hit mark moves with the cart, at the same offset from its center
