# assets Specification

## Purpose
Defines how graphics are declared and loaded by key, and how placeholders replace missing art.

## Requirements

### Requirement: Single asset manifest
Every graphic the game loads SHALL be declared once with its key, file name, type, frame size, frame count and Art ticket, and game code SHALL use only manifest keys.

#### Scenario: Manifest matches the art spec
- **WHEN** the unit tests compare the manifest with ASSETS.md
- **THEN** they fail unless file names, frame sizes and frame counts all agree

#### Scenario: Invalid entries are rejected
- **WHEN** the manifest has a duplicate key, a file name not matching `ss_<category>_<name>[_<anim>].png`, an unknown category, or a non-positive size
- **THEN** validation fails and names the entry

### Requirement: Placeholder fallback
When a declared file is missing, the game SHALL generate a placeholder of the declared size and frame count under the same key.

#### Scenario: Art not delivered
- **WHEN** the game loads without `ss_rider_archer_gallop.png`
- **THEN** a placeholder with the declared frame size and frame count is available under its key and development logs one warning listing all placeholder keys

#### Scenario: Art delivered
- **WHEN** the correctly named PNG is added and the game reloads
- **THEN** the real image is used and the key leaves the warning

### Requirement: Readable placeholders
Placeholders SHALL differ by category in both color and shape, so the scaffold can be read before any art lands.

#### Scenario: Viewed without color
- **WHEN** a target, an obstacle and the rider placeholder are viewed in grayscale
- **THEN** they can be told apart by shape

### Requirement: Artist-facing specification
ASSETS.md SHALL list every asset by Art ticket with file name, size, frames and notes, plus export conventions, the originality rule and delivery steps.

#### Scenario: Artist checks a ticket
- **WHEN** david opens ASSETS.md for an Art ticket from SS-22 to SS-28
- **THEN** they find the exact files, sizes and frame counts for it
