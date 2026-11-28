// The day table: what each tournament day's course is made of. Data only. Index 0 is Day 1.
//
//   length      rows of course to build before the closing calm segment (32 px each; at Trot a
//               row passes in about 0.36 s, at Canter 0.24 s)
//   pool        [segment id, weight] pairs; calm (tier 0) entries open, close and break up the course
//   maxBusyRun  how many busy segments may follow one another before a calm one (density)
//   kinds       the object kinds that day may use; every segment in its pool must keep to them
//
// Starting values; balanced in SS-18.

const DAY_1_KINDS = ['hay', 'fence', 'mud', 'chicken', 'arrowBundle', 'targetLarge', 'targetSmall', 'spectator'];
const DAY_2_KINDS = [...DAY_1_KINDS, 'barrel', 'cart', 'squire', 'pig'];
const DAY_3_KINDS = [...DAY_2_KINDS, 'herald', 'banner'];
const DAY_4_KINDS = [...DAY_3_KINDS, 'rival'];

/** @typedef {{length: number, pool: [string, number][], maxBusyRun: number, kinds: string[]}} Day */

/** @type {Day[]} */
export const DAYS = [
  {
    length: 200,
    pool: [
      ['calm-meadow', 2],
      ['calm-lane', 2],
      ['hay-left', 3],
      ['fence-right', 3],
      ['mud-middle', 3],
      ['hay-wall', 1],
      ['chicken-run', 2],
    ],
    maxBusyRun: 2,
    kinds: DAY_1_KINDS,
  },
  {
    length: 230,
    pool: [
      ['calm-meadow', 2],
      ['calm-lane', 2],
      ['hay-left', 2],
      ['fence-right', 2],
      ['mud-middle', 2],
      ['hay-wall', 2],
      ['fence-mud', 2],
      ['barrel-slalom', 2],
      ['chicken-run', 2],
      ['squire-post', 2],
      ['pig-crossing', 2],
    ],
    maxBusyRun: 3,
    kinds: DAY_2_KINDS,
  },
  {
    length: 260,
    pool: [
      ['calm-lists', 2],
      ['calm-meadow', 1],
      ['hay-left', 1],
      ['fence-right', 1],
      ['hay-wall', 2],
      ['fence-mud', 2],
      ['barrel-slalom', 2],
      ['cart-cross', 2],
      ['herald-row', 2],
      ['squire-post', 1],
      ['pig-crossing', 2],
    ],
    maxBusyRun: 3,
    kinds: DAY_3_KINDS,
  },
  {
    length: 300,
    pool: [
      ['calm-lists', 2],
      ['calm-lane', 1],
      ['hay-wall', 1],
      ['fence-mud', 2],
      ['barrel-slalom', 2],
      ['cart-cross', 2],
      ['barrel-gate', 2],
      ['herald-row', 2],
      ['double-jump', 1],
      ['pig-crossing', 1],
      ['rival-cut', 2],
    ],
    maxBusyRun: 4,
    kinds: DAY_4_KINDS,
  },
  {
    length: 340,
    pool: [
      ['calm-lists', 2],
      ['calm-meadow', 1],
      ['fence-mud', 1],
      ['barrel-slalom', 1],
      ['cart-cross', 2],
      ['barrel-gate', 2],
      ['herald-row', 2],
      ['double-jump', 2],
      ['gauntlet', 1],
      ['squire-post', 1],
      ['rival-cut', 2],
    ],
    maxBusyRun: 4,
    kinds: DAY_4_KINDS,
  },
  {
    length: 380,
    pool: [
      ['calm-lists', 2],
      ['calm-lane', 1],
      ['barrel-slalom', 1],
      ['cart-cross', 2],
      ['barrel-gate', 2],
      ['herald-row', 1],
      ['double-jump', 2],
      ['gauntlet', 2],
      ['banner-alley', 2],
      ['rival-cut', 1],
      ['rival-gauntlet', 2],
    ],
    maxBusyRun: 5,
    kinds: DAY_4_KINDS,
  },
  {
    length: 420,
    pool: [
      ['calm-lists', 2],
      ['calm-meadow', 1],
      ['cart-cross', 1],
      ['barrel-gate', 2],
      ['herald-row', 1],
      ['double-jump', 2],
      ['gauntlet', 3],
      ['banner-alley', 3],
      ['pig-crossing', 1],
      ['rival-gauntlet', 2],
    ],
    maxBusyRun: 5,
    kinds: DAY_4_KINDS,
  },
];
