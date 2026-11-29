import { RULES, SUB } from '../config/rules.js';
import { BY_KIND, DAYS, EMPTY, RANGE, SEGMENTS, SYMBOL_OF } from '../courses/index.js';
import { byRowThenCol, parseSegment, trailColumns } from './courseCheck.js';
import { nextInt, nextUint32, seedRng } from './rng.js';
import { phaseCycle } from './targets.js';

// Building a day's course: hand-made segments stitched in an order picked by a seeded RNG. The
// RNG is seeded from the run seed and the day, so a course never uses the run's own random numbers.
// A day's Bonus Range (SS-13) is stitched the same way from the range table, with the day mixed in
// differently, so building a range never changes a course.

/**
 * @typedef {object} Course
 * @property {number} day 1..7
 * @property {number} seed the run seed it was built from
 * @property {true} [range] set on a Bonus Range (SS-13)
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
 * What a course or range is stitched from: a day table entry, or the range table.
 * @typedef {{length: number, pool: [string, number][], maxBusyRun: number}} Plan
 */

/**
 * Stitch segments from `plan`'s pool in an order drawn from `rng`: a calm segment first, then busy
 * ones with a calm one after every maxBusyRun, until `plan.length` rows, then a closing calm one if the
 * last was busy. Returns the RNG after the draws, the segments with their start rows and the objects
 * placed on the whole course, sorted by row, then column.
 * @param {Plan} plan
 * @param {number} rng
 */
function stitch(plan, rng) {
  const { length, pool, maxBusyRun } = plan;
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
  return { rng, segments, objects, length: start };
}

/**
 * Give moving objects their draws, in place: moving obstacles a direction (rivals also get `ride`,
 * which draws nothing), then swinging and cart targets a phase. Returns the RNG after the draws.
 * @param {Course['objects']} objects
 * @param {number} rng
 * @param {import('../courses/days.js').Ratio} ride the rival speed to stamp
 */
function drawMotion(objects, rng, ride) {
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
    objects[i] = moves === 'rival' ? { ...objects[i], dir, ride } : { ...objects[i], dir };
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
  return rng;
}

/** @param {number} day */
function checkDay(day) {
  if (!Number.isInteger(day) || day < 1 || day > DAYS.length) {
    throw new Error(`Day must be an integer from 1 to ${DAYS.length}, got ${String(day)}`);
  }
}

/**
 * Build Day `day`'s course for a run seed. The same day and seed always give the same course.
 * @param {number} day 1..7
 * @param {number} seed unsigned 32-bit integer
 * @returns {Course}
 */
export function buildCourse(day, seed) {
  checkDay(day);
  seedRng(seed);
  const plan = DAYS[day - 1];
  const rng = nextUint32(seedRng((seed ^ Math.imul(day, 0x9e3779b1)) >>> 0)).value;
  const { rng: after, segments, objects, length } = stitch(plan, rng);
  drawMotion(objects, after, plan.rival);
  return { day, seed, length, segments, objects };
}

/**
 * Build Day `day`'s Bonus Range for a run seed (SS-13). The same day and seed always give the same range.
 * @param {number} day 1..7
 * @param {number} seed unsigned 32-bit integer
 * @returns {Course}
 */
export function buildRange(day, seed) {
  checkDay(day);
  seedRng(seed);
  const rng = nextUint32(seedRng((seed ^ Math.imul(day, 0x7f4a7c15)) >>> 0)).value;
  const { rng: after, segments, objects, length } = stitch(RANGE, rng);
  // Range kinds don't move today, so this draws nothing; it keeps a moving kind added later working.
  drawMotion(objects, after, RULES.obstacles.rival);
  return { day, seed, range: true, length, segments, objects };
}

/** Built courses by `day:seed`, and ranges by `range:day:seed`. Courses are pure and frozen, so runs can share them. */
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
  return cached(`${day}:${seed}`, () => buildCourse(day, seed));
}

/**
 * The range a range run plays (SS-13): buildRange, cached and frozen.
 * @param {number} day 1..7
 * @param {number} seed unsigned 32-bit integer
 * @returns {Course}
 */
export function rangeFor(day, seed) {
  return cached(`range:${day}:${seed}`, () => buildRange(day, seed));
}

/**
 * @param {string} key
 * @param {() => Course} build
 * @returns {Course}
 */
function cached(key, build) {
  let course = CACHE.get(key);
  if (!course) {
    course = deepFreeze(build());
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
  const name = course.range ? `Day ${course.day} range` : `Day ${course.day}`;
  return { name, segment: false, height: course.length, objects: course.objects };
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
