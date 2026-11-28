# Spec Delta

## ADDED Requirements

### Requirement: Release check
The project SHALL provide a command that reports whether the current commit is ready to tag, changing nothing.

#### Scenario: Ready
- **WHEN** `npm run release:check` runs on a clean `master` whose version is new, above the newest tag, and matches the changelog
- **THEN** it exits successfully and prints the tag to create

#### Scenario: Not ready
- **WHEN** the tree is dirty, the branch isn't `master`, the version is already tagged locally or on origin or isn't above the newest tag, or the changelog doesn't match
- **THEN** it exits with an error listing every problem found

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
