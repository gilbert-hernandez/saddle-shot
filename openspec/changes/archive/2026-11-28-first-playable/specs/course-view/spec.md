# Spec Delta

## ADDED Requirements

### Requirement: Finish line
The view SHALL draw a finish banner across the trail at the course's finish line, with a manifest asset, scrolling with the course like any other object. Once the run is finished the rider SHALL be drawn with its pace strip stopped, at the finish line.

#### Scenario: Finish comes into view
- **WHEN** the rider is within a screen's height of the finish line
- **THEN** the finish banner is visible across the whole trail at the finish line's position

#### Scenario: Rider at the finish
- **WHEN** the run is finished
- **THEN** the rider and the ground stop moving and the rider sits on the finish line
