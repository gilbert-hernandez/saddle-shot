import { describe, expect, it } from 'vitest';
import { RULES, SUB } from '../../src/config/rules.js';
import { DAYS } from '../../src/courses/index.js';
import {
  columnCenter,
  laneCenters,
  nearby,
  objectBox,
  objectPosition,
  overlaps,
  rivalReach,
  riderBox,
  touching,
} from '../../src/core/obstacles.js';

const TILE = 32 * SUB;
/**
 * @param {string} kind
 * @param {number} col
 * @param {number} row
 * @param {Partial<import('../../src/core/courseCheck.js').Placed>} [extra]
 * @returns {import('../../src/core/courseCheck.js').Placed}
 */
const at = (kind, col, row, extra = {}) => ({ kind, category: 'obstacle', col, row, rows: 1, ...extra });

describe('hitboxes', () => {
  it('centers lanes on the trail columns', () => {
    expect(laneCenters()).toEqual([144 * SUB, 176 * SUB, 208 * SUB]);
    expect(columnCenter(5)).toBe(176 * SUB);
  });

  it.each(['hay', 'fence', 'barrel', 'cart', 'mud', 'squire'])('gives a still %s its configured box', (kind) => {
    const { halfWidth, bottom, top } = RULES.obstacles.boxes[kind];
    const box = objectBox(at(kind, 5, 10), 0);
    expect(box).toEqual({
      left: (176 - halfWidth) * SUB,
      right: (176 + halfWidth) * SUB,
      bottom: 10 * TILE + bottom * SUB,
      top: 10 * TILE + top * SUB,
    });
    // A still object doesn't move as the rider comes on.
    expect(objectBox(at(kind, 5, 10), 9 * TILE)).toEqual(box);
  });

  it('boxes the rider around its distance', () => {
    expect(riderBox(176 * SUB, 1000)).toEqual({
      left: 166 * SUB,
      right: 186 * SUB,
      bottom: 1000 - 12 * SUB,
      top: 1000 + 12 * SUB,
    });
  });

  it('counts overlap but not touching edges', () => {
    const a = { left: 0, right: 10, bottom: 0, top: 10 };
    expect(overlaps(a, { left: 9, right: 20, bottom: 9, top: 20 })).toBe(true);
    expect(overlaps(a, { left: 10, right: 20, bottom: 0, top: 10 })).toBe(false);
    expect(overlaps(a, { left: 0, right: 10, bottom: 10, top: 20 })).toBe(false);
  });
});

describe('nearby objects', () => {
  const objects = Array.from({ length: 40 }, (_, row) => at('hay', 5, row));

  it('finds the rows within lookRows of the rider, including the window edges', () => {
    const rows = nearby(objects, 20 * TILE + 5).map((o) => o.row);
    const { lookRows } = RULES.obstacles;
    expect(rows).toEqual(Array.from({ length: 2 * lookRows + 1 }, (_, i) => 20 - lookRows + i));
  });

  it('finds nothing far from any object, and handles the course ends', () => {
    expect(nearby(objects, 200 * TILE)).toEqual([]);
    const { lookRows } = RULES.obstacles;
    expect(nearby(objects, 0).map((o) => o.row)).toEqual(Array.from({ length: lookRows + 1 }, (_, i) => i));
    expect(nearby([], 0)).toEqual([]);
  });

  it('touches only obstacles the rider overlaps', () => {
    const course = [at('barrel', 5, 10), at('barrel', 4, 10), at('arrowBundle', 6, 10, { category: 'pickup' })];
    expect(touching(course, 176 * SUB, 10 * TILE).map((o) => o.col)).toEqual([5]);
    expect(touching(course, 208 * SUB, 10 * TILE)).toEqual([]);
    expect(touching(course, 176 * SUB, 5 * TILE)).toEqual([]);
  });
});

describe('moving obstacles', () => {
  it('puts a chicken in its column when the rider reaches its row, and on the far side before', () => {
    const right = at('chicken', 5, 20, { dir: 1 });
    expect(objectPosition(right, 20 * TILE)).toEqual({ x: columnCenter(5), y: 20 * TILE });
    expect(objectPosition(right, 16 * TILE).x).toBeLessThan(columnCenter(5));
    expect(objectPosition(right, 22 * TILE).x).toBeGreaterThan(columnCenter(5));
    const left = at('chicken', 5, 20, { dir: -1 });
    expect(objectPosition(left, 16 * TILE).x).toBeGreaterThan(columnCenter(5));
    // Crossers stay on their row.
    expect(objectPosition(right, 16 * TILE).y).toBe(20 * TILE);
  });

  it('moves a pig more slowly than a chicken', () => {
    const shift = (kind) => columnCenter(5) - objectPosition(at(kind, 5, 20, { dir: 1 }), 18 * TILE).x;
    expect(shift('pig')).toBeGreaterThan(0);
    expect(shift('pig')).toBeLessThan(shift('chicken'));
  });

  it('starts a rival one column over and has it in its column by cutEndRows', () => {
    const { cutStartRows, cutEndRows, num, den } = RULES.obstacles.rival;
    const rival = at('rival', 5, 30, { dir: 1 });
    expect(objectPosition(rival, (30 - cutStartRows - 2) * TILE).x).toBe(columnCenter(4));
    const middle = objectPosition(rival, (30 - (cutStartRows + cutEndRows) / 2) * TILE).x;
    expect(middle).toBeGreaterThan(columnCenter(4));
    expect(middle).toBeLessThan(columnCenter(5));
    expect(objectPosition(rival, (30 - cutEndRows) * TILE).x).toBe(columnCenter(5));
    expect(objectPosition(at('rival', 5, 30, { dir: -1 }), 0).x).toBe(columnCenter(6));
    // The gap closes at (1 - num/den) of the rider's speed.
    const gap = (distance) => objectPosition(rival, distance).y - distance;
    expect(gap(20 * TILE) - gap(24 * TILE)).toBe(4 * TILE - Math.floor((4 * TILE * num) / den));
    expect(objectPosition(rival, 30 * TILE)).toEqual({ x: columnCenter(5), y: 30 * TILE });
  });

  it('rides a rival at the speed it was given (SS-12), meeting the rider at its row either way', () => {
    const slow = at('rival', 5, 30, { dir: 1, ride: { num: 1, den: 2 } });
    const fast = at('rival', 5, 30, { dir: 1, ride: { num: 2, den: 3 } });
    const d = 24 * TILE;
    // A faster rival rides more of the way itself, so it is nearer the rider and closes more slowly.
    expect(objectPosition(fast, d).y - d).toBe(6 * TILE - Math.trunc((6 * TILE * 2) / 3));
    expect(objectPosition(fast, d).y - d).toBeLessThan(objectPosition(slow, d).y - d);
    // Past the row, it stays ahead of the rider for longer.
    expect(objectPosition(fast, 34 * TILE).y - 34 * TILE).toBeGreaterThan(
      objectPosition(slow, 34 * TILE).y - 34 * TILE,
    );
    for (const rival of [slow, fast])
      expect(objectPosition(rival, 30 * TILE)).toEqual({ x: columnCenter(5), y: 30 * TILE });
    expect(objectPosition(at('rival', 5, 30, { dir: 1 }), d)).toEqual(objectPosition(slow, d));
  });

  it('searches enough rows to find the fastest rival in the day table while it overlaps the rider (SS-12)', () => {
    // From the rival's box (SS-18: 2..46 px) and the rider's (12 px either way).
    expect(rivalReach({ num: 1, den: 2 })).toEqual({ before: 20 * SUB, after: 116 * SUB });
    for (const [i, day] of DAYS.entries()) {
      const { before, after } = rivalReach(day.rival);
      // The rider's row is floor(distance / TILE): the furthest rows it can be from the rival's row
      // while they overlap, short of it and past it.
      const rows = Math.max(Math.floor((before + TILE - 1) / TILE), Math.floor((after - 1) / TILE));
      expect(rows, `Day ${i + 1}`).toBeLessThanOrEqual(RULES.obstacles.lookRows);
    }
  });

  it('finds a crash into the fastest rival on the same tick as checking every object', () => {
    const ride = DAYS.map((d) => d.rival).reduce((a, b) => (b.num * a.den > a.num * b.den ? b : a));
    const objects = [at('rival', 5, 30, { dir: 1, ride })];
    const all = (distance) =>
      objects.filter((o) => overlaps(objectBox(o, distance), riderBox(columnCenter(5), distance)));
    let first = null;
    for (let d = 20 * TILE; d < 40 * TILE && first === null; d += 3 * SUB) {
      expect(touching(objects, columnCenter(5), d)).toEqual(all(d));
      if (all(d).length > 0) first = d;
    }
    expect(first).not.toBeNull();
    // And it keeps finding it all the way past the row, where a faster rival lingers.
    for (let d = first; all(d).length > 0; d += 3 * SUB) expect(touching(objects, columnCenter(5), d)).toEqual(all(d));
  });

  it('gives integer, repeatable positions', () => {
    for (const kind of ['chicken', 'pig', 'rival']) {
      for (let d = 0; d < 40 * TILE; d += 777) {
        const a = objectPosition(at(kind, 4, 20, { dir: -1 }), d);
        expect(Number.isInteger(a.x) && Number.isInteger(a.y)).toBe(true);
        expect(objectPosition(at(kind, 4, 20, { dir: -1 }), d)).toEqual(a);
      }
    }
  });
});
