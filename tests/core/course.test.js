import { describe, expect, it } from 'vitest';
import { buildCourse, courseGrid, courseToAscii } from '../../src/core/course.js';
import { parseSegment, validateGrid } from '../../src/core/courseCheck.js';
import { createState } from '../../src/core/engine.js';
import { hashJson } from '../../src/core/hash.js';
import { DAYS, SEGMENTS } from '../../src/courses/index.js';
import { deepFreeze, numbersIn, run } from './helpers.js';

const tier = new Map(SEGMENTS.map((s) => [s.id, s.tier]));
const height = new Map(SEGMENTS.map((s) => [s.id, s.rows.length]));
const isCalm = (id) => tier.get(id) === 0;
const dayNumbers = DAYS.map((_, i) => i + 1);
const SEEDS = Array.from({ length: 200 }, (_, i) => Math.imul(i + 1, 2654435761) >>> 0);

// Recorded with seed 12345. A change here means course content or the building rules changed:
// update on purpose, and once scores exist, bump rulesVersion.
const COURSE_SEED = 12345;
const COURSE_FINGERPRINTS = [2980493368, 139578213, 1687371552, 2236113585, 926038236, 3031388337, 575612713];

describe('buildCourse', () => {
  it('gives identical courses for the same day and seed', () => {
    for (const day of dayNumbers) expect(buildCourse(day, 777)).toEqual(buildCourse(day, 777));
  });

  it('gives different orders for different seeds', () => {
    const orders = new Set(
      SEEDS.slice(0, 50).map((seed) =>
        buildCourse(1, seed)
          .segments.map((s) => s.id)
          .join(),
      ),
    );
    expect(orders.size).toBeGreaterThan(1);
  });

  it('uses only the day’s own pool', () => {
    for (const day of dayNumbers) {
      const pool = new Set(DAYS[day - 1].pool.map(([id]) => id));
      const used = buildCourse(day, COURSE_SEED).segments.map((s) => s.id);
      expect(
        used.filter((id) => !pool.has(id)),
        `Day ${day}`,
      ).toEqual([]);
    }
  });

  it.each([0, 8, 1.5, -1, '1', undefined])('rejects day %s', (day) => {
    expect(() => buildCourse(/** @type {number} */ (day), 1)).toThrow(`got ${String(day)}`);
  });

  it.each([-1, 0.5, 2 ** 32])('rejects seed %s', (seed) => {
    expect(() => buildCourse(1, seed)).toThrow(`got ${String(seed)}`);
  });

  it('gives integer-only plain data', () => {
    const course = buildCourse(7, COURSE_SEED);
    expect(numbersIn(course).every(Number.isInteger)).toBe(true);
    expect(JSON.parse(JSON.stringify(course))).toEqual(course);
    expect(course.objects.length).toBeGreaterThan(0);
  });

  it('places objects at their segment’s start row, sorted by row then column', () => {
    const course = buildCourse(3, COURSE_SEED);
    let start = 0;
    for (const { id, start: s } of course.segments) {
      expect(s).toBe(start);
      start += height.get(id);
    }
    expect(course.length).toBe(start);
    const sorted = [...course.objects].sort((a, b) => a.row - b.row || a.col - b.col);
    expect(course.objects).toEqual(sorted);
  });

  it('leaves run state alone', () => {
    const state = deepFreeze(createState(COURSE_SEED));
    buildCourse(1, COURSE_SEED);
    expect(run(state, 0, 10).state).toEqual(run(createState(COURSE_SEED), 0, 10).state);
  });
});

describe('course shape', () => {
  it.each(dayNumbers)('Day %i: calm ends, no repeats, breathers and length for 200 seeds', (day) => {
    const { length, pool, maxBusyRun } = DAYS[day - 1];
    const longestTwo = pool
      .map(([id]) => height.get(id))
      .sort((a, b) => b - a)
      .slice(0, 2)
      .reduce((a, b) => a + b, 0);
    for (const seed of SEEDS) {
      const course = buildCourse(day, seed);
      const ids = course.segments.map((s) => s.id);
      expect(isCalm(ids[0])).toBe(true);
      expect(isCalm(ids[ids.length - 1])).toBe(true);
      let busyRun = 0;
      ids.forEach((id, i) => {
        if (i > 0) expect(id).not.toBe(ids[i - 1]);
        busyRun = isCalm(id) ? 0 : busyRun + 1;
        expect(busyRun).toBeLessThanOrEqual(maxBusyRun);
      });
      expect(course.length).toBeGreaterThanOrEqual(length);
      expect(course.length).toBeLessThan(length + longestTwo);
    }
  });
});

describe('built courses', () => {
  it.each(dayNumbers)('Day %i passes the segment checks for 200 seeds', (day) => {
    for (const seed of SEEDS) expect(validateGrid(courseGrid(buildCourse(day, seed))), `seed ${seed}`).toEqual([]);
  });

  it('prints back a segment’s rows', () => {
    const segment = SEGMENTS.find((s) => s.id === 'gauntlet');
    const course = buildCourse(7, COURSE_SEED);
    const at = course.segments.find((s) => s.id === segment.id) ?? { id: segment.id, start: -1 };
    expect(at.start).toBeGreaterThanOrEqual(0);
    const ascii = courseToAscii(course);
    const top = course.length - at.start - segment.rows.length;
    expect(ascii.slice(top, top + segment.rows.length)).toEqual(segment.rows);
  });

  it('prints a one-segment course as exactly that segment', () => {
    for (const segment of SEGMENTS) {
      const { objects } = parseSegment(segment);
      const single = {
        day: 1,
        seed: 0,
        length: segment.rows.length,
        segments: [{ id: segment.id, start: 0 }],
        objects,
      };
      expect(courseToAscii(single), segment.id).toEqual(segment.rows);
    }
  });

  it('matches the recorded fingerprint for each day', () => {
    expect(dayNumbers.map((day) => hashJson(buildCourse(day, COURSE_SEED)))).toEqual(COURSE_FINGERPRINTS);
  });
});
