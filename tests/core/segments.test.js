import { describe, expect, it } from 'vitest';
import { COURSE } from '../../src/config/course.js';
import { parseSegment, validateGrid } from '../../src/core/courseCheck.js';
import { DAYS, SEGMENTS } from '../../src/courses/index.js';

const byId = new Map(SEGMENTS.map((s) => [s.id, s]));
const isCalm = (id) => byId.get(id)?.tier === 0;

describe('segments', () => {
  it('have unique ids', () => {
    const seen = new Set();
    const duplicates = SEGMENTS.map((s) => s.id).filter((id) => seen.has(id) || !seen.add(id));
    expect(duplicates).toEqual([]);
  });

  it('have a tier from 0 to 4', () => {
    for (const { id, tier } of SEGMENTS) expect([0, 1, 2, 3, 4], id).toContain(tier);
  });

  it('include at least 3 calm and 12 busy segments', () => {
    expect(SEGMENTS.filter((s) => s.tier === 0).length).toBeGreaterThanOrEqual(3);
    expect(SEGMENTS.filter((s) => s.tier > 0).length).toBeGreaterThanOrEqual(12);
  });

  it.each(SEGMENTS.map((s) => [s.id, s]))('%s parses and is valid', (_id, segment) => {
    expect(validateGrid(parseSegment(segment))).toEqual([]);
  });

  it('keep calm segments free of obstacles', () => {
    for (const segment of SEGMENTS.filter((s) => s.tier === 0)) {
      const obstacles = parseSegment(segment).objects.filter((o) => o.category === 'obstacle');
      expect(obstacles, segment.id).toEqual([]);
    }
  });
});

describe('day table', () => {
  it('has one entry per tournament day', () => {
    expect(DAYS).toHaveLength(COURSE.days);
    expect(DAYS).toHaveLength(7);
  });

  it('never gets shorter', () => {
    for (let d = 1; d < DAYS.length; d += 1) expect(DAYS[d].length).toBeGreaterThanOrEqual(DAYS[d - 1].length);
  });

  it.each(DAYS.map((day, i) => [i + 1, day]))('Day %i names real segments, with a calm and two busy', (_n, day) => {
    const ids = day.pool.map(([id]) => id);
    expect(ids.filter((id) => !byId.has(id))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter(isCalm).length).toBeGreaterThanOrEqual(1);
    expect(ids.filter((id) => !isCalm(id)).length).toBeGreaterThanOrEqual(2);
    for (const [id, weight] of day.pool) expect(Number.isInteger(weight) && weight > 0, id).toBe(true);
    expect(Number.isInteger(day.length) && day.length > 0).toBe(true);
    expect(Number.isInteger(day.maxBusyRun) && day.maxBusyRun > 0).toBe(true);
  });

  it.each(DAYS.map((day, i) => [i + 1, day]))('Day %i uses only its allowed kinds', (n, day) => {
    const wrong = day.pool.flatMap(([id]) =>
      parseSegment(byId.get(id))
        .objects.filter((o) => !day.kinds.includes(o.kind))
        .map((o) => `Day ${n}: ${id} uses ${o.kind}`),
    );
    expect(wrong).toEqual([]);
  });
});

describe('special targets in the day table (SS-11)', () => {
  const SPECIAL = ['pennant', 'targetSwing', 'targetCart', 'targetCarried'];
  const FIRST_DAY = { pennant: 2, targetSwing: 3, targetCart: 4, targetCarried: 5 };
  /** @param {{pool: [string, number][]}} day */
  const kindsInPool = (day) =>
    new Set(day.pool.flatMap(([id]) => parseSegment(/** @type {any} */ (byId.get(id))).objects.map((o) => o.kind)));

  it.each(DAYS.map((day, i) => [i + 1, day]))(
    'Day %i allows each special target from its day on, and uses it',
    (n, day) => {
      const used = kindsInPool(day);
      for (const kind of SPECIAL) {
        const allowed = n >= FIRST_DAY[kind];
        expect(day.kinds.includes(kind), `${kind} on Day ${n}`).toBe(allowed);
        if (allowed) expect(used.has(kind), `a ${kind} segment in Day ${n}'s pool`).toBe(true);
      }
    },
  );
});
