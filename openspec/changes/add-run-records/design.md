# Design

## Context

See proposal.md (Why). What already exists:

- The engine (`src/core/engine.js`) is pure and deterministic: `step(state, mask)` with one integer input mask per 60 Hz tick, and every scoring fact is already an event (`arrowLanded`, `targetHit` with `ring`, `deadCenter`, `base`, `crowd`, `points`; `crowdChanged` with `multiplier`). `state.crowd.peak` already tracks the peak multiplier.
- The tournament (`src/core/tournament.js`) is plain data passed from scene to scene. `endDay(t, state)` / `endRange(t, state)` take a settled engine state and return a new tournament with a `DayRecord` (and `RangeRecord`).
- `RideScene.update` is the single place the game steps the engine: `step(this.engine, this.keyboard.mask(), this.course)`. Rides keep stepping during `FLOW.endDelayMs` after they settle, and `settled(this.engine)` is called after that delay.
- Dev keys (`devEnd`, `devGameOver`) end rides with hand-built states. `tournamentFrom` places tournaments at any day for dev tools and tests. E2E helpers (`makeInvulnerable`, `steerTo`, `setCrowd`) write into `scene.engine`.
- `RULES_VERSION` is 6. Determinism tests pin course and range fingerprints, so the engine state shape must not change.
- Splat Attack has the same record feature (`src/run/record.js`, `src/core/replay.js`, `scripts/replays.js`). We follow its shape and naming where it fits. Its own `bests.js` predates Arcade and is not copied.
- Arcade Scores v1 (Arcade repo: `docs/high-scores.md`, `resources/js/scores/client/arcade-scores.js`, ARC-11 to ARC-14) is the shared high-score contract. Games are served same-origin under `/builds/{slug}/{version}/` in an iframe, so all games share one localStorage and every key must contain the slug. The client exposes `loadBest(slug, mode)` and `recordScore({ game, mode, score, gameVersion, timeMs, stats })` → `{ best, isNew }`; it stores `best` per mode plus a `pending` queue (20 newest) in `arcade.scores.v1.<slug>`, and posts `arcade:score` to the parent when framed. `POST /scores` accepts `stats` only as at most 20 numbers with `[A-Za-z0-9_]{1,32}` keys, requires `gameVersion` to equal the catalog version, and rejects scores above `max_per_second × (timeMs / 1000 + 5)`. A permanent 422 makes the page drop the entry from `pending`. No other game has adopted the client yet; Saddle Shot is the first.

## Goals / Non-Goals

**Goals:**
- Stats and records computed by the same pure code in the browser and in Node, so verification is byte-for-byte the same computation.
- No change to the engine state, fingerprints, scoring or `RULES_VERSION`.
- A forgotten `RULES_VERSION` bump fails `npm test`, not only a manual script.

- High scores that work unchanged on the Arcade site: the game only talks to the copied client.

**Non-Goals:**
- Compact or binary record encoding. JSON with run-length inputs is enough for a 7-day run.
- Replaying a run in the browser.

## Decisions

### 1. Stats come from events, not from new engine state
`src/core/stats.js` exports `createRideStats()` and `addRideEvents(stats, events)`, a pure reducer: `landed` (+1 per `arrowLanded`), `hits`, `bullseyes` (`ring === RULES.targets.rings`), `deadCenters`, `crowdPeak` (max of 1 and each `crowdChanged.multiplier`), `paceBonus` (`points - base * crowd` per `targetHit`). `accuracy(stats)` returns `floor(hits * 100 / landed)` or null. `addRunTotals` sums ride stats (max for `crowdPeak`).

*Why:* adding counters to `State` would change every fingerprint and the pinned determinism values for no gameplay reason. Every number we need is already in events, and `points - base * crowd` is exactly the pace multiplier's contribution because `hitPoints` computes `floor(base * num / den) * crowd`.
*Alternative:* derive stats only at verification time. Rejected: the Tally needs them live, and two code paths would drift.

### 2. Inputs and stats ride on the tournament
`RideScene` keeps an input log (`src/core/replay.js`: `createInputLog()`, `recordInput(log, mask)`, appending `[mask, ticks]` pairs) and a stats object. Each tick it records the mask it passes to `step` and adds that tick's events to the stats. On settle it calls `endDay(t, state, { inputs, stats })` / `endRange(t, state, { inputs, stats })`. The tournament stores them on the day / range record. When the third argument is missing, `recordable` becomes false for the rest of the run.

*Why:* the tournament already travels between scenes and already owns per-day records, so the run record is a pure function of the final tournament (`runRecord(tournament, gameVersion)`). Old callers (sim, tests) keep working; they just produce unrecordable tournaments unless they pass inputs.
*Alternative:* a separate run log in scene data next to the tournament. Rejected: two objects to keep in step across five scenes.

Ticks recorded run from the ride's first step through the steps during the end delay, up to the tick `settled` is called. Replay steps every recorded tick and then requires the ride to be settled by `courseOutcome` (moved from `src/util/runFlow.js` to `src/core/replay.js` and re-exported, since Node verification needs it and it's pure). Extra ticks after settling don't change the score, so this is exact.

### 3. Recordable flag
- `createTournament` sets `recordable: true`.
- `tournamentFrom` sets it false for any placed tournament (it doesn't start a new Day 1 run).
- `RideScene` has `this.edited = false`; dev keys and e2e helpers set it to true; a settled ride passes no `{inputs, stats}` when `edited` is true, which makes the tournament unrecordable through the same path as dev keys.

*Why:* the scene can't detect writes to `scene.engine` by itself, and browser-side re-verification was ruled out (proposal Non-goals). A single flag set by the few tools that edit state is simple and testable.

### 4. Record format and verification
`src/core/record.js`:
- `RECORD_FORMAT = 'saddle-shot-run'`, `RECORD_VERSION = 1`.
- `runRecord(tournament, gameVersion)` returns null unless `tournament.result !== null && tournament.recordable`. It records `ticks` (the sum of every ride's input tick counts) and copies each day's `{ day, score, inputs, stats, range?: { score, finished, bonus, points, inputs, stats } }` plus `seed`, `result`, `score`, `rulesVersion` and `totals`.
- `validateRecord(record)` checks shape only and throws `Invalid run record: …`: types, seed range, masks within `0..127` (the 7 input bits), tick counts positive safe integers, total ticks per ride ≤ `REPLAY.maxRideTicks` (config; 10 minutes at 60 Hz, far above any real ride), days 1..7 in order.
- `verifyRecord(record)` returns `{ ok, difference?, breakdown }`. It rejects a different `rulesVersion` before replaying, then rebuilds the run with `createTournament(seed)` → for each day `startDay` → step its inputs (collecting stats with the same reducer) → require settled → `endDay(t, state, {inputs, stats})` → if the claimed day has a range, `startRange` → … → `endRange`. It then compares recomputed against claimed field by field in a fixed order (per-day course score, stats, range fields, then totals, run score, result, day count) and reports the first difference as `Day 2 course score: claimed 140, recomputed 120`. It also rejects a record that claims more days than the run reached or claims a range for a day that lost the run.

Verification lives in `src/core/` so the browser e2e test can import and run it in the page, proving the browser's record verifies with the Node code.

### 5. `npm run replays` and the guard
`scripts/replays.js`:
- With a file argument: `validateRecord` + `verifyRecord`, print the per-day breakdown, exit 0 or 1.
- With no argument: for each `replays/*.json` (`{ rulesVersion, expected, record }`) whose `rulesVersion` equals `RULES_VERSION`, verify it; on any difference print the file and the difference, ask for a `RULES_VERSION` bump, exit 1, write nothing. Stored files from an older `rulesVersion` are skipped with a note.
- `--generate`: rebuild the stored records with the autopilot (`src/sim/`) and write them with the current `RULES_VERSION`. `replays/lost.json` is the first seed whose run is lost on Day 2 or later; `replays/best.json` is the run reaching the furthest over seeds 1–500 (the first won run, if any).
- The autopilot's tournament runner (`rideTournament`) gains an option to collect inputs and stats so it produces recordable tournaments.

`tests/replays.test.js` runs the same guard check (shared from a small pure module, e.g. `scripts/replayCheck.js`), so `npm test` fails on a forgotten bump. One full won run replays in well under a second in Node, since the sim already rides hundreds.

### 6. High scores through Arcade Scores v1
- **Client.** `src/score/arcadeScores.js` is a byte-for-byte copy of the Arcade client. A unit test compares it against `~/Arcade/resources/js/scores/client/arcade-scores.js` when that file exists (skipped otherwise, e.g. in CI), and ESLint/Prettier/typecheck ignore it if its style differs, so nobody "fixes" the copy.
- **Wrapper.** `src/score/scores.js` is the only importer of the client:
  - `scoreMode(rulesVersion)` → `` `tournament-r${rulesVersion}` ``, with the prefix in `SCORES` config. *Why:* the protocol's own advice is a new mode name when scores stop being comparable; tying it to `RULES_VERSION` makes that automatic. *Trade-off:* each bump needs the Arcade catalog's `modes` updated (README says so); until then the server rejects the new mode with a 422 and the page drops those runs, while local bests still work.
  - `scoreEntry(record)` → `{ game: 'saddle-shot', mode, score, gameVersion, timeMs, stats }`. `timeMs = floor(record.ticks * 1000 / RULES.ticksPerSecond)`. `stats` is the eight integer totals; `accuracy` is omitted when null, because the server rejects non-numbers. *Why ticks, not wall-clock:* the replay can recompute it exactly, and pauses or idle intro cards don't inflate it. Arcade's `max_per_second` must be measured from these values (README and SS-20 note).
  - `showBest(rulesVersion, storage?)` wraps `loadBest`; `recordRun(record, options?)` wraps `recordScore` and also writes the full record to `saddle-shot.lastRecord` in try/catch; `readLastRecord(storage?)`.
  - Options pass through to the client (`storage`, `target`, `now`, `makeId`) so unit tests use a `Map`-backed storage and a stub target.
- **Scenes.** `GameOverScene` builds `runRecord(tournament, __APP_VERSION__)`; when it isn't null it calls `recordRun` and shows `NEW BEST` (`isNew`) or `BEST n` (`best.score`); when it is null it shows `showBest` only. `TitleScene` shows `BEST n` from `showBest`. The dev key (`DEBUG.keys.record`, `R`, unused by controls) downloads `readLastRecord()` as `saddle-shot-<seed>-<score>.json` through a Blob link, only when `DEBUG.enabled`.
- **Why the record stays out of `stats`:** SS-29 suggested putting it there, but the inputs aren't numbers; the server would 422 it for good and the page would drop the run. Posting records needs an optional field added to the protocol and server support (future ARC ticket). `seed` and `rulesVersion` in `stats` let that later check match a stored score to a record.

### 7. Tally lines
`tallyLines` adds the five stats lines after `DAY SCORE` when the last day record has `stats`; labels live in `FLOW.tally`. The Tally grows from 5 to 10 lines, so `layout.tally.lines.spacing` (and `y`) is adjusted in both the landscape and portrait layouts, and the layout test that checks the Tally fits the panel covers 10 lines.

## Risks / Trade-offs

- [Record size: inputs change many times a second while drawing] → Run-length encoding keeps a full 7-day run in the tens of KB, well under localStorage limits. A failed write is caught and ignored.
- [An e2e helper edits state without setting `edited`] → helpers are all in `e2e/support.js`; each one that writes `scene.engine` sets the flag, and the record e2e test plays with no helpers at all.
- [Stored replays depend on the autopilot, which may change] → the guard compares results of the stored *inputs*, not the autopilot's current output, so autopilot changes don't trip it. Only `--generate` uses the autopilot.
- [Steps during the end delay depend on frame timing] → they are recorded like any other tick, so the replay is still exact; only the tick count varies between plays, never the score.
- [The Arcade client changes upstream] → the copy test fails locally when the files differ; re-copy and rerun the tests, as the Arcade README says.
- [A `RULES_VERSION` bump ships before the catalog lists the new mode] → posts are rejected and dropped, local bests are fine. The README's release notes for a bump say to update the catalog in the same release.
- [Verification proves determinism, not honesty] → accepted; stated in proposal Non-goals. A future leaderboard can add server-side checks.

## Migration Plan

No saved data exists yet (SS has never stored scores), so nothing to migrate. `RECORD_VERSION` starts at 1; a future format change bumps it and `validateRecord` rejects older ones with a message.
