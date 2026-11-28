import { RULES } from './rules.js';

// Playfield and course tunables shared by the scenes. The geometry comes from the rules (SS-3).
export const COURSE = {
  tile: RULES.tile,
  // The playfield: 11 tiles across, the 3 middle ones are the trail, the rest are verges.
  columns: RULES.columns,
  trailColumns: RULES.trailColumns,
  width: RULES.columns * RULES.tile, // 352
  // Tournament length (Day 1..days).
  days: 7,
};

/** First and last column of the trail (0-based, inclusive). */
export function trailColumnRange(columns = COURSE.columns, trail = COURSE.trailColumns) {
  const first = Math.floor((columns - trail) / 2);
  return { first, last: first + trail - 1 };
}
