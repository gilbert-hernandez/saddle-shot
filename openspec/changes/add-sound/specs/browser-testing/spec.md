# Spec Delta

## ADDED Requirements

### Requirement: Sound coverage
Development builds SHALL keep a log of the sounds the game starts (key and engine tick or time) that browser tests can read and clear. It SHALL list sounds that were started, not ones dropped while muted or before the first input. Browser tests SHALL cover:
- a course ridden by a test script that fires, hits a target, misses, jumps and changes pace, logging the twang, a thunk, the miss thud, the jump and landing, the pace sounds and hoofbeats;
- the pause menu's SOUND button and M muting sound, with the log staying empty while muted;
- the mute choice surviving a page reload;
- an idle title screen logging nothing before the first input.

These tests SHALL pass in headless browsers with no audio device.

#### Scenario: Ride sounds stop playing
- **WHEN** a change stops engine events from reaching the sound player
- **THEN** `npm run e2e` fails

#### Scenario: Mute forgotten
- **WHEN** a change stops saving the mute choice
- **THEN** `npm run e2e` fails

#### Scenario: Sound before input
- **WHEN** a change plays a sound on the title screen before any input
- **THEN** `npm run e2e` fails
