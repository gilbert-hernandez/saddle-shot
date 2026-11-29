import { describe, expect, it } from 'vitest';
import { buildCourse, cachedCourses, courseFor, courseGrid, courseToAscii } from '../../src/core/course.js';
import { parseSegment, validateGrid } from '../../src/core/courseCheck.js';
import { createState } from '../../src/core/engine.js';
import { hashJson } from '../../src/core/hash.js';
import { phaseCycle } from '../../src/core/targets.js';
import { DAYS, SEGMENTS } from '../../src/courses/index.js';
import { deepFreeze, numbersIn, run } from './helpers.js';

const tier = new Map(SEGMENTS.map((s) => [s.id, s.tier]));
const height = new Map(SEGMENTS.map((s) => [s.id, s.rows.length]));
const isCalm = (id) => tier.get(id) === 0;
const dayNumbers = DAYS.map((_, i) => i + 1);
const SEEDS = Array.from({ length: 200 }, (_, i) => Math.imul(i + 1, 2654435761) >>> 0);

// Recorded with seed 12345. A change here means course content or the building rules changed:
// update on purpose, and once scores exist, bump rulesVersion.
// SS-11: special-target segments joined the Day 2-7 pools; Day 1 is unchanged.
// SS-12: rivals carry their day's speed and the rival segments gained a row, so Days 4-7 (the days
// with rivals) changed; Days 1-3 didn't.
const COURSE_SEED = 12345;
const COURSE_FINGERPRINTS = [2035234814, 3702490127, 3204683987, 873784230, 1123497929, 3211820880, 4227476183];

describe('courseFor', () => {
  it('returns the same frozen course for the same day and seed', () => {
    const course = courseFor(2, 4242);
    expect(courseFor(2, 4242)).toBe(course);
    expect(course).toEqual(buildCourse(2, 4242));
    expect(Object.isFrozen(course)).toBe(true);
    expect(Object.isFrozen(course.objects[0])).toBe(true);
  });

  it('builds different courses for different keys', () => {
    expect(courseFor(2, 4242)).not.toEqual(courseFor(3, 4242));
    expect(courseFor(2, 4242)).not.toEqual(courseFor(2, 4243));
  });

  it('keeps the cache small', () => {
    for (let seed = 0; seed < 50; seed += 1) courseFor(1, seed);
    expect(cachedCourses()).toBeLessThanOrEqual(8);
  });
});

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

  it('gives moving objects a seeded direction, forced for rivals on edge columns', () => {
    const dirs = new Set();
    let rivals = 0;
    for (const seed of SEEDS.slice(0, 50)) {
      for (const object of buildCourse(4, seed).objects) {
        const moving = ['chicken', 'pig', 'rival'].includes(object.kind);
        expect('dir' in object, `${object.kind} at row ${object.row}`).toBe(moving);
        if (!moving) continue;
        expect([-1, 1]).toContain(object.dir);
        dirs.add(object.dir);
        if (object.kind === 'rival') {
          rivals += 1;
          // It starts one column the other way from where it moves, and that must be on the trail.
          expect(object.col - object.dir).toBeGreaterThanOrEqual(4);
          expect(object.col - object.dir).toBeLessThanOrEqual(6);
        }
      }
    }
    expect(dirs).toEqual(new Set([-1, 1]));
    expect(rivals).toBeGreaterThan(0);
  });

  it('gives swinging and cart targets a seeded phase within their cycle, drawn after directions (SS-11)', () => {
    const phases = new Set();
    let carriers = 0;
    for (const seed of SEEDS.slice(0, 50)) {
      for (const object of buildCourse(7, seed).objects) {
        const cycle = phaseCycle(object.kind);
        expect('phase' in object, `${object.kind} at row ${object.row}`).toBe(cycle > 0);
        if (object.kind === 'targetCarried') carriers += 1;
        if (cycle === 0) continue;
        expect(Number.isInteger(object.phase)).toBe(true);
        expect(object.phase).toBeGreaterThanOrEqual(0);
        expect(object.phase).toBeLessThan(cycle);
        phases.add(`${object.kind}:${object.phase}`);
      }
    }
    expect(phases.size).toBeGreaterThan(1);
    expect(carriers).toBeGreaterThan(0);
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

  it("gives every rival its day's speed, and nothing else a speed (SS-12)", () => {
    for (const day of dayNumbers) {
      for (const seed of SEEDS.slice(0, 20)) {
        for (const object of buildCourse(day, seed).objects) {
          if (object.kind === 'rival') expect(object.ride, `Day ${day}`).toEqual(DAYS[day - 1].rival);
          else expect(object.ride).toBeUndefined();
        }
      }
    }
    expect(DAYS[6].rival).toEqual({ num: 2, den: 3 });
  });

  it('matches the recorded fingerprint for each day', () => {
    expect(dayNumbers.map((day) => hashJson(buildCourse(day, COURSE_SEED)))).toEqual(COURSE_FINGERPRINTS);
  });
});
