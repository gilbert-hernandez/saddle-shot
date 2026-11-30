# Proposal

## Why

Vikunja: **SS-14**, with **SS-29** (Adopt Arcade Scores v1) folded in as SS-29 itself asks once ARC-11 is done. Target version: **0.1.5** (patch bump). Score is the point of Saddle Shot, and the game will be listed on the Arcade site (arcade.hernandez.solutions), which collects high scores from every game through **Arcade Scores v1** (Arcade repo, `docs/high-scores.md`). Today a run leaves nothing behind: the Tally shows only the day score, the clean course, the range and the run score; the end screen shows one number; nothing remembers a best; and nothing reaches the Arcade page. A future verified leaderboard will also need every run to be replayable to recompute its score. This change makes runs leaderboard-ready (as in Splat Attack) and Arcade-ready, without building a leaderboard.

## What Changes

- **Course tally breakdown.** Between `DAY SCORE` and `CLEAN COURSE`, the Tally shows the day's course stats: `ACCURACY <n>%`, `BULLSEYES <n>`, `DEAD CENTERS <n>`, `CROWD PEAK x<n>` and `PACE BONUS <points>`. The clean-course (`CLEAN COURSE`), Bonus Range (`BONUS RANGE`, `RANGE FINISH`) and `RUN SCORE` lines stay as they are. Every number comes from the run itself, not from the screen.
- **Ride stats from engine events.** A new pure module in `src/core/` adds up a ride's stats from the events the engine already sends: arrows landed, target hits, bullseyes (ring 10), dead centers, crowd peak and pace bonus (the points the pace multiplier added). The engine state, its fingerprints and scoring are unchanged.
- **Inputs recorded per ride.** The course and range scenes record every tick's input mask, run-length encoded, and hand the inputs and stats to the tournament when the ride ends. Each day record keeps its course's and its range's inputs and stats.
- **Run records.** A run that ends (won or lost) produces a JSON **run record**: format, record version, game version, `rulesVersion`, seed, result, run score, ticks played, per-day inputs, scores and stats, and run totals. It holds nothing that identifies the player.
- **Recordable runs only.** A run whose state a dev key or test helper edited, or a tournament placed at a later day, is marked not recordable. It gets no record, records no score and posts nothing.
- **Replay verification in Node.** `npm run replays -- <file>` replays a record day by day with the real engine and tournament, recomputes every score, stat and the result, and exits 0 only when everything matches, naming the first difference otherwise. A record from another `rulesVersion`, or one that is malformed, is rejected with a message.
- **Rules version guard.** `npm run replays` with no file checks stored records in `replays/` (made by the autopilot). If a change alters a stored result while `RULES_VERSION` is unchanged, it fails and asks for a bump, and so does `npm test`. `npm run replays -- --generate` rewrites them after a bump. This change doesn't affect scores, so `RULES_VERSION` stays 6.
- **High scores through Arcade Scores v1.** Arcade's reference client is copied in unchanged as `src/score/arcadeScores.js`. Personal bests live in `arcade.scores.v1.saddle-shot`, one mode per rules version: **`tournament-r<RULES_VERSION>`** (now `tournament-r6`), so a scoring change starts a new leaderboard as the protocol asks. The title screen shows the best (`BEST <n>`) and the end screen shows `NEW BEST` or `BEST <n>`. At game over a recordable run calls `recordScore` with the run score, the game version, `timeMs` worked out from ticks played (pauses and intro cards don't count) and eight numeric `stats`: `accuracy`, `bullseyes`, `deadCenters`, `crowdPeak`, `paceBonus`, `days`, `seed`, `rulesVersion`. When the game is framed by its Arcade page, the client posts the run to it; standalone, it only stores it. Storage failures mean "no best" and the game carries on. No accounts and no network calls from the game.
- **Full run record stays local.** The Arcade server only accepts up to 20 numbers in `stats`, so the run record is not posted. The last one is kept in the game's own key, `saddle-shot.lastRecord`.
- **Dev builds.** A dev key on the end screen downloads the last run record as a JSON file that `npm run replays` accepts. Production builds have no such key.

## Non-goals

- A leaderboard, accounts, or any call from the game to a server. The Arcade page does the posting.
- Server-side replay verification. It needs an optional field added to Arcade Scores v1 and a way for the site to run the engine, so it's a future ARC ticket. The `seed` and `rulesVersion` in `stats` let a later check find the matching record.
- Anti-cheat. Replay verification proves a score follows from the inputs; it doesn't prove a person made the inputs.
- Changes to the Arcade repo. The catalog `scores` block for `saddle-shot` (modes, `max_score`, `max_per_second` measured from real runs) is added there once the game is listed (SS-20).
- Separate Bonus Range leaderboards. Range points are part of the run score, so there is one mode.
- Migrating earlier score keys. SS has never stored scores, so there is nothing to migrate.
- Tally and end-screen art, layout polish, a full run breakdown on the end screen, and play-again flow changes (SS-15). This change adds lines with the existing text style and layout config only.
- Changing scoring. The clean-course bonus is still the horseshoe it gives, not points, and the pace bonus is reported, not changed.
- Touch input recording (SS-16). Touch will produce the same masks, so nothing here changes for it.
- `npm run sim` (PLAN.md lists it under SS-14, but SS-12 already shipped it).

## Capabilities

### New Capabilities
- `run-records`: ride stats, input recording, the run record and its format, recordable runs, replay verification (`npm run replays`), the stored-record rules-version guard, the local last record and the dev download key.
- `high-scores`: Arcade Scores v1 adoption: the copied client, the `saddle-shot` slug and `tournament-r<n>` mode, what each recorded run carries (`timeMs`, `stats`), bests on the title and end screens, posting to the framed Arcade page, and guarded storage.

### Modified Capabilities
- `core-engine`: the rules version requirement gains the comparison rule (scores compare only within one `rulesVersion`, through its own score mode) and the guard that enforces it.
- `tournament`: day records carry each ride's inputs and stats; the tournament says whether it is recordable; ending a ride without inputs makes it not recordable.
- `game-flow`: the Tally shows the course stats lines; the end screen shows the best or NEW BEST; the title shows the best.
- `browser-testing`: a browser run produces a record that verifies in Node and a score entry in Arcade storage; a framed run posts `arcade:score`; test helpers that edit state mark the run not recordable; production has no download key.

## Impact

- Core: new `src/core/stats.js` (ride stats from events), `src/core/replay.js` (run-length input log, replaying a ride), `src/core/record.js` (build, validate and verify a run record); `src/core/tournament.js` (`endDay` / `endRange` take an optional `{inputs, stats}`, `recordable`, day and range records carry inputs and stats); `src/config/rules.js` doc comment only (`RULES_VERSION` stays 6); a `REPLAY` block in `src/config/` (record format, max ticks per ride, last-record key) and a `SCORES` block (slug `saddle-shot`, mode prefix `tournament-r`).
- Scores: new `src/score/arcadeScores.js` (copied unchanged from `~/Arcade/resources/js/scores/client/arcade-scores.js`), new `src/score/scores.js` (mode name, entry and stats from a run record, last-record storage; thin wrapper over the client).
- Scenes and UI: `RideScene` (record masks and stats each tick, pass them on settle, `edited` flag), `CourseScene` / `BonusRangeScene` dev keys (no inputs, so not recordable), `TallyScene` and `tallyLines` in `src/util/runFlow.js` (stats lines; `tournamentFrom` marks placed runs not recordable), `GameOverScene` (records the score, shows best / NEW BEST, saves the last record, dev download key), `TitleScene` (best line), `src/config/flow.js` labels, `src/config/layout.js` (title and end-screen best lines, Tally spacing for the longer list in both layouts), `src/config/display.js` (`DEBUG.keys.record`).
- Scripts: new `scripts/replays.js` and `npm run replays`; stored records in `replays/`.
- Tests: new `tests/core/stats.test.js`, `tests/core/replay.test.js`, `tests/core/record.test.js`, `tests/scores.test.js`, `tests/replays.test.js` (the guard); updates to `tournament`, `runFlow` and `sim` tests; e2e `flow.spec.js`, `support.js` (helpers set `edited`), new `e2e/records.spec.js` (including a framed page), `production.spec.js`. The client's own tests stay in the Arcade repo.
- README ("Run records" and "High scores" sections, including updating the Arcade catalog's `modes` when `RULES_VERSION` rises), `package.json` 0.1.5, CHANGELOG. No new dependencies.
