## ADDED Requirements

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
