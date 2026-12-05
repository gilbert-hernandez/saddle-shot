## ADDED Requirements

### Requirement: Text readable on the art
Text drawn on delivered parchment art (the HUD side panels and top bar, the Tally and end screen panels, and menu buttons) SHALL use the configured ink colors (text, muted and accent) from the SS-21 palette. On a placeholder panel the light text colors SHALL stay. Text drawn over the delivered title background SHALL have an ink outline.

#### Scenario: Ink on parchment
- **WHEN** the HUD, the Tally or the end screen is shown with its panel art delivered
- **THEN** its text is drawn in the ink colors

#### Scenario: Light text on placeholders
- **WHEN** a panel's art is a placeholder (dev `?placeholders=` flag)
- **THEN** the text on it keeps the light colors

#### Scenario: Outlined over the title art
- **WHEN** the title screen is shown with its background art delivered
- **THEN** the best score, the hints and the version label have an ink outline
