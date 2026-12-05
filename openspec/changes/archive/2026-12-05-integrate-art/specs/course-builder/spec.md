## ADDED Requirements

### Requirement: Day scenery
Each day table entry SHALL name a scenery for its verges: lists, castle or village. Scenery SHALL only change how the course is drawn: courses built from the same seed, their fingerprints, scores and run records SHALL be the same whatever the scenery. By default Days 1 and 2 SHALL use the lists, Days 3 and 4 the village and Days 5 to 7 the castle.

#### Scenario: Every day has a scenery
- **WHEN** the day table is loaded
- **THEN** every day names one of lists, castle or village

#### Scenario: Unknown scenery
- **WHEN** a day names a scenery that isn't lists, castle or village
- **THEN** the day table tests fail naming the day and the scenery

#### Scenario: Scenery doesn't change the course
- **WHEN** Day 3's scenery is changed and its course is built again from the same seed
- **THEN** the course fingerprint is unchanged
