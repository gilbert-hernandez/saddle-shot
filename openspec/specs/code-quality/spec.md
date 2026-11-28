# code-quality Specification

## Purpose
Defines the automated checks that keep the code consistent and catch likely bugs, locally and in CI.

## Requirements

### Requirement: Combined check
The project SHALL provide one command that runs the format check, lint, type-check and unit tests in order, stopping at the first failure.

#### Scenario: All checks pass
- **WHEN** a developer runs `npm run check` on a clean checkout
- **THEN** every step passes and the command exits successfully

#### Scenario: A check fails
- **WHEN** a source file has an undefined variable, a wrong JSDoc type, or off-style formatting
- **THEN** `npm run check` exits with an error naming the file

### Requirement: Individual checks
The project SHALL provide separate commands to format, check formatting, lint, type-check and report unit-test coverage.

#### Scenario: Coverage includes untested files
- **WHEN** a developer runs `npm run coverage`
- **THEN** a table and an HTML report list every file in `src/`, including those no test loads

### Requirement: Own ports
The dev server, the browser tests and the production-build tests SHALL each use a fixed port of their own that no other local game uses, and fail rather than move to another port.

#### Scenario: Another game's dev server is running
- **WHEN** Gun Hands or Splat Attack is running its dev server and a developer runs `npm run dev`
- **THEN** Saddle Shot starts on port 5177

#### Scenario: Port taken
- **WHEN** port 5177 is already in use
- **THEN** `npm run dev` exits with an error instead of picking another port

### Requirement: Continuous integration
Every push and pull request SHALL run the combined check, the production build and the browser tests.

#### Scenario: Failing browser test
- **WHEN** a browser test fails in CI
- **THEN** the run fails and its report and videos can be downloaded

### Requirement: Engine purity lint
Lint SHALL fail when engine code, course data or the rules configuration imports anything other than other engine files, course data files or the rules configuration, uses a browser or Node global (including the clock and `globalThis`), uses `Math` functions other than `abs`, `floor`, `imul`, `max` and `min`, writes a non-integer number literal, uses a dynamic import, or reads `import.meta`. Course data SHALL import nothing outside course data and the rules configuration. The rules configuration SHALL import nothing.

#### Scenario: Random number in the engine
- **WHEN** an engine file calls `Math.random()`
- **THEN** `npm run lint` fails and names the file

#### Scenario: Phaser in the engine
- **WHEN** an engine file imports `phaser`
- **THEN** `npm run lint` fails and names the file

#### Scenario: Fractional constant
- **WHEN** the rules configuration contains `1.5`
- **THEN** `npm run lint` fails and names the file

#### Scenario: Course data imports the engine
- **WHEN** a course data file imports an engine file or a scene
- **THEN** `npm run lint` fails and names the file

#### Scenario: Engine reads course data
- **WHEN** an engine file imports a course data file
- **THEN** the purity rule does not report it

#### Scenario: Code outside the engine
- **WHEN** a scene uses `Math.random()` or the clock
- **THEN** the purity rule does not report it
