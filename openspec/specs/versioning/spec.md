# versioning Specification

## Purpose
Defines where the game version comes from, how it is shown, and how it stays in step with the changelog.

## Requirements

### Requirement: Single version source
The version SHALL be defined only in `package.json` and shown on the title screen.

#### Scenario: Production build
- **WHEN** the production build of version 0.0.1 shows the title
- **THEN** the label reads `v0.0.1`

#### Scenario: Development build
- **WHEN** the dev server shows the title
- **THEN** the label reads `v0.0.1-dev (<commit>)`, or `v0.0.1-dev` when no commit is available

### Requirement: Changelog agreement
The newest dated version in CHANGELOG.md SHALL equal the `package.json` version.

#### Scenario: Forgotten changelog entry
- **WHEN** `package.json` is bumped without a matching changelog section
- **THEN** `npm test` fails and shows both versions

### Requirement: Release check
The project SHALL provide a command that reports whether the current commit is ready to tag, changing nothing. From version 0.2.0 on, a commit SHALL NOT be ready while any manifest file is missing from the art folder or the art check reports a problem.

#### Scenario: Ready
- **WHEN** `npm run release:check` runs on a clean `master` whose version is new, above the newest tag, and matches the changelog, and every manifest file is delivered and passes the art check
- **THEN** it exits successfully and prints the tag to create

#### Scenario: Not ready
- **WHEN** the tree is dirty, the branch isn't `master`, the version is already tagged locally or on origin or isn't above the newest tag, or the changelog doesn't match
- **THEN** it exits with an error listing every problem found

#### Scenario: Placeholders left
- **WHEN** the version is 0.2.0 or later and a manifest file is missing or fails the art check
- **THEN** it exits with an error naming the files

#### Scenario: Before the art milestone
- **WHEN** the version is below 0.2.0 and some art files are missing
- **THEN** missing art is not a problem for the release check

#### Scenario: Origin unreachable
- **WHEN** the tags on origin can't be read
- **THEN** it exits with an error saying so

### Requirement: Release archive
The project SHALL provide a command that builds the current release and writes a versioned archive of the build and its SHA-256 checksum.

#### Scenario: Ready
- **WHEN** `npm run release:archive` runs on a commit that is ready to tag, or is already tagged with its version
- **THEN** it writes `release/saddle-shot-<version>.tar.gz` and a checksum file that verifies it

#### Scenario: Not ready
- **WHEN** the tree is dirty, the branch isn't `master`, the changelog doesn't match, or the version's tag points at another commit
- **THEN** it exits with an error and writes nothing
