// The range table (SS-13): what every day's Bonus Range is made of. Data only, like the day table.
//
//   length      rows of range to build before the closing calm segment. With busy range segments at
//               most 12 rows and calm ones at most 8, a range comes out 52-71 rows: longer than a Trot
//               covers in RULES.range.timeTicks and shorter than a Canter does (tests/core/range.test.js)
//   pool        [segment id, weight] pairs, range segments only (ids start with 'range-')
//   maxBusyRun  how many busy segments may follow one another before a calm one
//   kinds       the object kinds a range may use: jumps, targets and arrow bundles. No moving objects and
//               no penalty objects
//
// Every day draws from this one pool; only the seed makes the ranges differ. Starting values; balanced
// in SS-18.

/** @type {import('./days.js').Day['kinds']} */
const KINDS = ['hay', 'fence', 'arrowBundle', 'targetLarge', 'targetSmall', 'pennant'];

/** @typedef {{length: number, pool: [string, number][], maxBusyRun: number, kinds: string[]}} Range */

/** The most rows a busy and a calm range segment may have, which keeps range lengths in bounds (checked in tests). */
export const RANGE_SEGMENT_ROWS = { busy: 12, calm: 8 };

/** @type {Range} */
export const RANGE = {
  length: 52,
  pool: [
    ['range-calm', 1],
    ['range-pennants', 1],
    ['range-hay', 2],
    ['range-fences', 2],
    ['range-hurdles', 2],
    ['range-gallery', 2],
  ],
  maxBusyRun: 3,
  kinds: KINDS,
};
