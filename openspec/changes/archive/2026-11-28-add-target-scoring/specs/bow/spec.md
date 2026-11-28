# Spec Delta

## MODIFIED Requirements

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
