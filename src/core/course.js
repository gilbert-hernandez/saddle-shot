import { RULES } from '../config/rules.js';
import { DAYS, EMPTY, SEGMENTS, SYMBOL_OF } from '../courses/index.js';
import { byRowThenCol, parseSegment } from './courseCheck.js';
import { nextInt, nextUint32, seedRng } from './rng.js';

// Building a day's course: hand-made segments stitched in an order picked by a seeded RNG. The
// RNG is seeded from the run seed and the day, so a course never uses the run's own random numbers.

/**
 * @typedef {object} Course
 * @property {number} day 1..7
 * @property {number} seed the run seed it was built from
 * @property {number} length rows
 * @property {{id: string, start: number}[]} segments in order, with the row each starts on
 * @property {import('./courseCheck.js').Placed[]} objects sorted by row, then column
 */

/** Every segment, parsed once. */
const PARSED = new Map(SEGMENTS.map((segment) => [segment.id, { tier: segment.tier, grid: parseSegment(segment) }]));

/**
 * @param {number} rng
 * @param {[string, number][]} entries [id, weight]
 * @param {string | null} previous left out unless it's the only choice
 * @returns {{rng: number, id: string}}
 */
function pick(rng, entries, previous) {
  const others = entries.filter(([id]) => id !== previous);
  const choices = others.length > 0 ? others : entries;
  const total = choices.reduce((sum, [, weight]) => sum + weight, 0);
  const draw = nextInt(rng, total);
  let left = draw.value;
  for (const [id, weight] of choices) {
    if (left < weight) return { rng: draw.rng, id };
    left -= weight;
  }
  /* c8 ignore next */
  throw new Error('unreachable');
}

/**
 * Build Day `day`'s course for a run seed. The same day and seed always give the same course.
 * @param {number} day 1..7
 * @param {number} seed unsigned 32-bit integer
 * @returns {Course}
 */
export function buildCourse(day, seed) {
  if (!Number.isInteger(day) || day < 1 || day > DAYS.length) {
    throw new Error(`Day must be an integer from 1 to ${DAYS.length}, got ${String(day)}`);
  }
  seedRng(seed);
  const { length, pool, maxBusyRun } = DAYS[day - 1];
  let rng = nextUint32(seedRng((seed ^ Math.imul(day, 0x9e3779b1)) >>> 0)).value;
  const calm = pool.filter(([id]) => PARSED.get(id)?.tier === 0);
  const busy = pool.filter(([id]) => PARSED.get(id)?.tier !== 0);

  /** @type {string[]} */
  const order = [];
  let rows = 0;
  /** @param {[string, number][]} entries */
  const add = (entries) => {
    const picked = pick(rng, entries, order.length > 0 ? order[order.length - 1] : null);
    rng = picked.rng;
    order.push(picked.id);
    rows += /** @type {{grid: {height: number}}} */ (PARSED.get(picked.id)).grid.height;
  };

  add(calm);
  let busyRun = 0;
  while (rows < length) {
    if (busyRun >= maxBusyRun) {
      add(calm);
      busyRun = 0;
    } else {
      add(busy);
      busyRun += 1;
    }
  }
  if (busyRun > 0) add(calm);

  /** @type {Course['segments']} */
  const segments = [];
  /** @type {Course['objects']} */
  const objects = [];
  let start = 0;
  for (const id of order) {
    const { grid } = /** @type {{grid: import('./courseCheck.js').Grid}} */ (PARSED.get(id));
    segments.push({ id, start });
    for (const object of grid.objects) objects.push({ ...object, row: object.row + start });
    start += grid.height;
  }
  return { day, seed, length: start, segments, objects: objects.sort(byRowThenCol) };
}

/**
 * A course as a grid, for validateGrid.
 * @param {Course} course
 * @returns {import('./courseCheck.js').Grid}
 */
export function courseGrid(course) {
  return { name: `Day ${course.day}`, segment: false, height: course.length, objects: course.objects };
}

/**
 * Draw a course in the segment format: one 11-character string per row, top row first.
 * @param {Course} course
 * @returns {string[]}
 */
export function courseToAscii(course) {
  const rows = Array.from({ length: course.length }, () => Array(RULES.columns).fill(EMPTY));
  for (const { kind, col, row } of course.objects) rows[row][col] = SYMBOL_OF[kind];
  return rows.map((row) => row.join('')).reverse();
}
