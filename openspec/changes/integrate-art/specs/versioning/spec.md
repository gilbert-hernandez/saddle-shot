## MODIFIED Requirements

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
