# Spec Delta

## MODIFIED Requirements

### Requirement: Bow during crashes and after the run
A crash SHALL cancel a draw in progress without using an arrow. Reaching the finish line SHALL also cancel a draw in progress without using an arrow. Arrows already in flight SHALL keep flying and land during a crash, after the run is over and after the run is finished. No draw SHALL start during a crash, once the run is over or once the run is finished.

#### Scenario: Crash while drawing
- **WHEN** the rider crashes while drawing with 5 arrows
- **THEN** the draw ends, the quiver stays at 5 and nothing fires when the bit is released

#### Scenario: Arrow lands during a crash
- **WHEN** the rider crashes one tick after firing
- **THEN** the arrow still lands where it would have, during the crash

#### Scenario: Drawing at the finish
- **WHEN** the rider reaches the finish line while drawing with 5 arrows
- **THEN** the draw ends, the quiver stays at 5 and nothing fires when the bit is released

#### Scenario: No draw after the finish
- **WHEN** a draw bit is pressed on a finished run
- **THEN** no draw starts and no `dryDraw` is reported
