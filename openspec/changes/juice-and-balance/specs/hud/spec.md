## ADDED Requirements

### Requirement: Crowd meter flash
When the crowd multiplier goes up a level, the HUD's crowd multiplier and crowd meter SHALL flash for a short configured time, in both orientations. A meter change that leaves the multiplier the same, or lowers it, SHALL NOT flash. The flash SHALL follow the engine's `crowdChanged` events and SHALL still play while the browser prefers reduced motion.

#### Scenario: Level-up flash
- **WHEN** the meter rises from 2 to 3 and the multiplier goes from ×1 to ×2
- **THEN** the HUD shows ×2 and the crowd meter flashes for the configured time

#### Scenario: Drop doesn't flash
- **WHEN** a crash drops the multiplier from ×3 to ×1
- **THEN** the HUD shows ×1 without a flash
