import { RULES, SUB } from '../config/rules.js';
import { BY_KIND, DAYS, EMPTY, SEGMENTS, SYMBOL_OF } from '../courses/index.js';
import { byRowThenCol, parseSegment, trailColumns } from './courseCheck.js';
import { nextInt, nextUint32, seedRng } from './rng.js';
import { phaseCycle } from './targets.js';

// Building a day's course: hand-made segments stitched in an order picked by a seeded RNG. The
// RNG is seeded from the run seed and the day, so a course never uses the run's own random numbers.

/**
 * @typedef {object} Course
 * @property {number} day 1..7
 * @property {number} seed the run seed it was built from
 * @property {number} length rows
 * @property {{id: string, start: number}[]} segments in order, with the row each starts on
 * @property {import('./courseCheck.js').Placed[]} objects sorted by row, then column; moving obstacles have a
 *   dir, rivals their day's speed (ride), swinging and cart targets a phase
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
  const { length, pool, maxBusyRun, rival } = DAYS[day - 1];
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
  objects.sort(byRowThenCol);

  // Moving obstacles get a direction, drawn after the order so the draws never change it. A rival on
  // an edge column must start on the trail, so its direction is forced and draws nothing. Rivals also
  // get their day's speed (SS-12), which draws nothing.
  const { first, last } = trailColumns();
  for (let i = 0; i < objects.length; i += 1) {
    const { kind, col } = objects[i];
    const { moves } = BY_KIND[kind];
    if (moves !== 'cross' && moves !== 'rival') continue;
    let dir;
    if (moves === 'rival' && col === first) dir = -1;
    else if (moves === 'rival' && col === last) dir = 1;
    else {
      const draw = nextInt(rng, 2);
      rng = draw.rng;
      dir = draw.value === 0 ? -1 : 1;
    }
    objects[i] = moves === 'rival' ? { ...objects[i], dir, ride: rival } : { ...objects[i], dir };
  }
  // Swinging and cart targets get a phase, drawn after every direction so a course without special
  // targets draws exactly what it did before they existed (SS-11).
  for (let i = 0; i < objects.length; i += 1) {
    const cycle = phaseCycle(objects[i].kind);
    if (cycle === 0) continue;
    const draw = nextInt(rng, cycle);
    rng = draw.rng;
    objects[i] = { ...objects[i], phase: draw.value };
  }
  return { day, seed, length: start, segments, objects };
}

/** Built courses by `day:seed`. Courses are pure and frozen, so runs can share them. */
const CACHE = new Map();
const CACHE_LIMIT = 8;

/**
 * @template T
 * @param {T} value
 * @returns {T}
 */
function deepFreeze(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

/**
 * The course a run plays: buildCourse, cached and frozen.
 * @param {number} day 1..7
 * @param {number} seed unsigned 32-bit integer
 * @returns {Course}
 */
export function courseFor(day, seed) {
  const key = `${day}:${seed}`;
  let course = CACHE.get(key);
  if (!course) {
    course = deepFreeze(buildCourse(day, seed));
    if (CACHE.size >= CACHE_LIMIT) CACHE.clear();
    CACHE.set(key, course);
  }
  return course;
}

/**
 * Where a course ends, in sub-pixels: the start of the row after its last. A run is finished once
 * the rider's distance reaches it. A course without a length (a test fixture) has no finish.
 * @param {{length?: number}} course
 * @returns {number}
 */
export function finishLine(course) {
  return course.length === undefined ? Infinity : course.length * RULES.tile * SUB;
}

/** How many courses are cached (for tests). */
export function cachedCourses() {
  return CACHE.size;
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
