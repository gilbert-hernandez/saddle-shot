# Spec Delta

## MODIFIED Requirements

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
