import { describe, expect, it } from 'vitest';
import { COURSE } from '../../src/config/course.js';
import { parseSegment, validateGrid } from '../../src/core/courseCheck.js';
import { buildCourse } from '../../src/core/course.js';
import { BY_KIND, DAYS, RANGE, RANGE_SEGMENT_ROWS, SCENERIES, SEGMENTS } from '../../src/courses/index.js';
import { hashJson } from '../../src/core/hash.js';

const byId = new Map(SEGMENTS.map((s) => [s.id, s]));
const isCalm = (id) => byId.get(id)?.tier === 0;
const isRange = (id) => id.startsWith('range-');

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

  it("gives every day a rival speed below the rider's (SS-12)", () => {
    for (const [i, { rival }] of DAYS.entries()) {
      expect(Number.isInteger(rival.num) && Number.isInteger(rival.den), `Day ${i + 1}`).toBe(true);
      expect(rival.num > 0 && rival.num < rival.den, `Day ${i + 1}`).toBe(true);
    }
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

  it.each(DAYS.map((day, i) => [i + 1, day]))('Day %i names no range segment (SS-13)', (n, day) => {
    expect(
      day.pool
        .map(([id]) => id)
        .filter(isRange)
        .map((id) => `Day ${n}: ${id}`),
    ).toEqual([]);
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

describe('day scenery (SS-17)', () => {
  it('names a known scenery for every day', () => {
    // Lists the offenders, so a failure names the day and the scenery.
    const unknown = DAYS.flatMap((d, i) => (SCENERIES.includes(d.scenery) ? [] : [`Day ${i + 1}: ${d.scenery}`]));
    expect(unknown).toEqual([]);
  });

  it('defaults to the lists, then the village, then the castle', () => {
    expect(DAYS.map((d) => d.scenery)).toEqual(['lists', 'lists', 'village', 'village', 'castle', 'castle', 'castle']);
  });

  it("doesn't change the course", () => {
    const before = hashJson(buildCourse(3, 2026));
    const saved = DAYS[2].scenery;
    try {
      DAYS[2].scenery = 'castle';
      expect(hashJson(buildCourse(3, 2026))).toBe(before);
    } finally {
      DAYS[2].scenery = saved;
    }
  });
});

describe('range table (SS-13)', () => {
  const ids = RANGE.pool.map(([id]) => id);
  const rangeSegments = SEGMENTS.filter((s) => isRange(s.id));

  it('names only real range segments, with a calm and two busy', () => {
    expect(ids.filter((id) => !byId.has(id))).toEqual([]);
    expect(ids.filter((id) => !isRange(id))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter(isCalm).length).toBeGreaterThanOrEqual(1);
    expect(ids.filter((id) => !isCalm(id)).length).toBeGreaterThanOrEqual(2);
    for (const [id, weight] of RANGE.pool) expect(Number.isInteger(weight) && weight > 0, id).toBe(true);
    expect(Number.isInteger(RANGE.length) && RANGE.length > 0).toBe(true);
    expect(Number.isInteger(RANGE.maxBusyRun) && RANGE.maxBusyRun > 0).toBe(true);
  });

  it('uses every range segment', () => {
    expect(rangeSegments.map((s) => s.id).filter((id) => !ids.includes(id))).toEqual([]);
  });

  it('keeps range segments to the range kinds: no moving or penalty objects', () => {
    const wrong = rangeSegments.flatMap((segment) =>
      parseSegment(segment)
        .objects.filter((o) => !RANGE.kinds.includes(o.kind))
        .map((o) => `${segment.id} uses ${o.kind}`),
    );
    expect(wrong).toEqual([]);
    for (const kind of RANGE.kinds) {
      expect(BY_KIND[kind].moves, kind).toBeNull();
      expect(BY_KIND[kind].category, kind).not.toBe('penalty');
    }
  });

  it('keeps range segments short enough for the clock', () => {
    for (const { id, tier, rows } of rangeSegments) {
      expect(rows.length, id).toBeLessThanOrEqual(tier === 0 ? RANGE_SEGMENT_ROWS.calm : RANGE_SEGMENT_ROWS.busy);
    }
  });

  it('keeps targets out of the first and last row, so they stay apart across seams', () => {
    for (const segment of rangeSegments) {
      const { height, objects } = parseSegment(segment);
      for (const o of objects.filter((t) => t.category === 'target')) {
        expect(o.row > 0 && o.row < height - 1, `${segment.id} row ${height - o.row}`).toBe(true);
      }
    }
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

describe('difficulty ramp (SS-12)', () => {
  const PENALTY = ['spectator', 'herald', 'banner'];
  /** Averages over seeds 1-200 for one day, with rival speed as a fraction. */
  const measure = (day) => {
    let length = 0;
    let obstacles = 0;
    let moving = 0;
    let penalties = 0;
    for (let seed = 1; seed <= 200; seed += 1) {
      const course = buildCourse(day, seed);
      length += course.length;
      for (const { kind, category } of course.objects) {
        if (category === 'obstacle') obstacles += 1;
        if (category === 'target' && BY_KIND[kind].moves) moving += 1;
        if (PENALTY.includes(kind)) penalties += 1;
      }
    }
    return {
      length: length / 200,
      'obstacles per 100 rows': (obstacles * 100) / length,
      'moving targets': moving / 200,
      'penalty objects': penalties / 200,
    };
  };
  const days = DAYS.map((_, i) => measure(i + 1));

  it('makes each day longer than the one before', () => {
    for (let i = 1; i < days.length; i += 1) {
      expect(days[i].length, `Day ${i + 1} length`).toBeGreaterThan(days[i - 1].length);
    }
  });

  it.each(['obstacles per 100 rows', 'moving targets', 'penalty objects'])(
    'never has fewer %s than the day before',
    (measureName) => {
      for (let i = 1; i < days.length; i += 1) {
        expect(days[i][measureName], `Day ${i + 1} ${measureName}`).toBeGreaterThanOrEqual(days[i - 1][measureName]);
      }
    },
  );

  it('never has slower rivals than the day before', () => {
    for (let i = 1; i < DAYS.length; i += 1) {
      const a = DAYS[i - 1].rival;
      const b = DAYS[i].rival;
      expect(b.num * a.den, `Day ${i + 1} rival speed`).toBeGreaterThanOrEqual(a.num * b.den);
    }
  });
});
