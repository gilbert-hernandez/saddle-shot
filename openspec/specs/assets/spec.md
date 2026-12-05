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

### Requirement: Delivered art check
The project SHALL provide a command that checks the art folder against the manifest, changing nothing. It SHALL list, by Art ticket, the files delivered and the files still missing. It SHALL report every PNG in the folder that the manifest doesn't declare, every declared file whose image size isn't its frame width × frame count by its frame height, and every file that isn't a readable PNG. It SHALL exit with an error when it reports any problem, and succeed with missing files alone. The unit tests SHALL fail when a delivered file's size doesn't match its manifest entry.

#### Scenario: Wrong size
- **WHEN** `ss_rider_archer_gallop.png` is delivered at 96×48 while the manifest declares 4 frames of 32×48
- **THEN** the art check exits with an error naming the file, the size it has and the size it should have (128×48), and the unit tests fail

#### Scenario: Misspelled file
- **WHEN** `ss_rider_archer_galop.png` is in the art folder
- **THEN** the art check exits with an error naming it as a file the manifest doesn't declare

#### Scenario: Progress by ticket
- **WHEN** every SS-23 file is delivered and no SS-24 file is
- **THEN** the art check shows SS-23 complete, lists every SS-24 file as missing, and exits successfully

### Requirement: Rider shadow asset
The manifest and ASSETS.md SHALL declare `ss_rider_archer_shadow.png`, a 32×48 single-frame image delivered with SS-22: a soft shadow of the horse and rider on the ground, drawn under the rider.

#### Scenario: Declared for SS-22
- **WHEN** the manifest is compared with ASSETS.md
- **THEN** both list the rider shadow under SS-22 at 32×48 with 1 frame

### Requirement: Artwork license notice
ART-LICENSE.md SHALL state that the delivered artwork is copyright its artist with all rights reserved and not covered by the code's license, and SHALL list the delivered art files by Art ticket.

#### Scenario: Art delivered
- **WHEN** an Art ticket's files are added to the art folder
- **THEN** ART-LICENSE.md lists them under that ticket
