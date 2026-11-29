## MODIFIED Requirements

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
