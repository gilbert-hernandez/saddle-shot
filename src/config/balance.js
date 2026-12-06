// How the game's balance is measured (SS-18): the pace `npm run sim` rides each day at, and the
// targets `npm run sim -- --check` holds the report to. These describe the measuring, not the game:
// nothing in src/core/ reads them, so changing them moves no score and needs no rules-version bump.

/** @typedef {import('../core/rider.js').Pace} Pace */

export const BALANCE = {
  // The pace a player rides each day at, Day 1 first: a beginner trots the first days, and a player
  // who has got that far canters the later ones.
  referencePace: /** @type {Pace[]} */ (['trot', 'trot', 'canter', 'canter', 'canter', 'canter', 'canter']),
  targets: {
    // Median seconds of the finished rides: Day 1 and Day 7, never falling day to day.
    day1Seconds: { min: 60, max: 75 },
    day7Seconds: { min: 100, max: 120 },
    // Finish rate, percent: Day 1 and Day 7 between, never rising day to day. Day 1 is as hard as
    // Gilbert's first playtests found it (2026-12-05: two finishes in five, "not too difficult").
    day1FinishPct: { min: 40, max: 60 },
    day7FinishPct: { min: 5, max: 20 },
    // A day's median finished-range points at most this share (num/den) of its median course score.
    rangeShare: { num: 1, den: 2 },
  },
};
