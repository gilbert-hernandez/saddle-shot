// Playfield and course tunables shared by the scenes and, from SS-3, the engine.
const TILE = 32;
const COLUMNS = 11;

export const COURSE = {
  tile: TILE,
  // The playfield: 11 tiles across, the 3 middle ones are the trail, the rest are verges.
  columns: COLUMNS,
  trailColumns: 3,
  width: COLUMNS * TILE, // 352
  // Tournament length (Day 1..days).
  days: 7,
  // SS-1 stub only: how fast the placeholder course scrolls, in px per second. SS-3 replaces it.
  stubScrollSpeed: 120,
};

/** First and last column of the trail (0-based, inclusive). */
export function trailColumnRange(columns = COURSE.columns, trail = COURSE.trailColumns) {
  const first = Math.floor((columns - trail) / 2);
  return { first, last: first + trail - 1 };
}
