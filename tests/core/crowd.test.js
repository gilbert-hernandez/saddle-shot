import { describe, expect, it } from 'vitest';
import { RULES, SUB } from '../../src/config/rules.js';
import {
  applyCrowd,
  createCrowd,
  crowdLevel,
  penaltyAt,
  penaltyRules,
  spendVolley,
  volleyArrows,
} from '../../src/core/crowd.js';
import { tileKey } from '../../src/core/obstacles.js';
import { targetCenter } from '../../src/core/targets.js';

// SS-10: the crowd rules in isolation. Engine-level crowd tests are in crowdEngine.test.js.

const PX = SUB;
const { full } = RULES.crowd;

/**
 * @param {string} kind
 * @param {number} col
 * @param {number} row
 * @returns {import('../../src/core/courseCheck.js').Placed}
 */
const penalty = (kind, col, row) => ({ kind, category: 'penalty', col, row, rows: 1 });

/** @param {number} meter @param {boolean} [volley] */
const crowdAt = (meter, volley = false) => ({ meter, volley, peak: crowdLevel(meter) });

describe('crowd meter', () => {
  it('starts empty at x1 with no volley', () => {
    expect(createCrowd()).toEqual({ meter: 0, volley: false, peak: 1 });
  });

  it('steps the multiplier every levelEvery up to x5', () => {
    expect([0, 2, 3, 8, 11, 12].map(crowdLevel)).toEqual([1, 1, 2, 3, 4, 5]);
  });

  it('moves the meter and reports the change', () => {
    const events = [];
    const crowd = applyCrowd(crowdAt(2), 1, 'hit', 7, events);
    expect(crowd).toEqual({ meter: 3, volley: false, peak: 2 });
    expect(events).toEqual([{ type: 'crowdChanged', tick: 7, from: 2, to: 3, multiplier: 2, reason: 'hit' }]);
  });

  it('clamps at both ends and reports nothing when the meter does not move', () => {
    const events = [];
    expect(applyCrowd(crowdAt(1), -6, 'crash', 0, events).meter).toBe(0);
    const empty = crowdAt(0);
    expect(applyCrowd(empty, -3, 'crash', 0, events)).toBe(empty);
    const top = crowdAt(full, true);
    expect(applyCrowd(top, 1, 'hit', 0, events)).toBe(top);
    expect(events.map((e) => e.type)).toEqual(['crowdChanged']);
  });

  it('keeps the peak multiplier after a drop', () => {
    let crowd = applyCrowd(createCrowd(), 9, 'hit', 0, []);
    crowd = applyCrowd(crowd, -9, 'crash', 1, []);
    expect(crowd.meter).toBe(0);
    expect(crowd.peak).toBe(4);
  });

  it('calls a volley once on reaching full, not again while ready, and again after it is spent', () => {
    const events = [];
    let crowd = applyCrowd(crowdAt(full - 1), 1, 'hit', 1, events);
    expect(crowd.volley).toBe(true);
    expect(events.map((e) => e.type)).toEqual(['crowdChanged', 'volleyReady']);

    events.length = 0;
    crowd = applyCrowd(crowd, -3, 'penalty', 2, events);
    crowd = applyCrowd(crowd, 3, 'hit', 3, events);
    expect(crowd.volley).toBe(true);
    expect(events.filter((e) => e.type === 'volleyReady')).toEqual([]);

    events.length = 0;
    crowd = spendVolley(crowd, 4, events);
    expect(crowd).toMatchObject({ meter: RULES.crowd.volley.meterAfter, volley: false });
    expect(events).toEqual([
      { type: 'crowdChanged', tick: 4, from: full, to: RULES.crowd.volley.meterAfter, multiplier: 3, reason: 'volley' },
    ]);
    crowd = applyCrowd(crowd, full, 'hit', 5, events);
    expect(crowd.volley).toBe(true);
    expect(events.at(-1)).toEqual({ type: 'volleyReady', tick: 5 });
  });

  it('never raises the meter when a volley is spent below meterAfter', () => {
    const events = [];
    const crowd = spendVolley(crowdAt(2, true), 0, events);
    expect(crowd).toEqual({ meter: 2, volley: false, peak: 1 });
    expect(events).toEqual([]);
  });
});

describe('penalty objects', () => {
  it('hits inside and on the edge of each kind, and misses just outside', () => {
    for (const kind of ['spectator', 'herald', 'banner']) {
      const object = penalty(kind, 1, 20);
      const c = targetCenter(object);
      const r = penaltyRules(kind).radius * PX;
      expect(penaltyAt([object], c.x, c.y)?.object).toBe(object);
      expect(penaltyAt([object], c.x + r, c.y)?.key).toBe(tileKey(object));
      expect(penaltyAt([object], c.x, c.y - r)).not.toBeNull();
      expect(penaltyAt([object], c.x + r + 1, c.y)).toBeNull();
    }
  });

  it('ignores targets and other objects', () => {
    const butt = /** @type {import('../../src/core/courseCheck.js').Placed} */ ({
      kind: 'targetLarge',
      category: 'target',
      col: 1,
      row: 20,
      rows: 1,
    });
    const c = targetCenter(butt);
    expect(penaltyAt([butt], c.x, c.y)).toBeNull();
  });

  it('gives a spot between neighbours to the nearer one', () => {
    // With radii under 16 px, circles on neighbouring tiles never overlap, so each owns its side.
    expect(Math.max(...Object.values(RULES.crowd.penalties).map((p) => p.radius))).toBeLessThan(16);
    const left = penalty('spectator', 1, 30);
    const right = penalty('banner', 2, 30);
    const cl = targetCenter(left);
    const cr = targetCenter(right);
    expect(penaltyAt([left, right], cl.x + 4 * PX, cl.y)?.object).toBe(left);
    expect(penaltyAt([left, right], cr.x - 4 * PX, cr.y)?.object).toBe(right);
    expect(penaltyAt([left, right], cl.x + 16 * PX, cl.y)).toBeNull();
  });
});

describe('volley arrows', () => {
  it('spreads three arrows along the course, behind, aimed and ahead', () => {
    const arrow = { side: 1, fromX: 0, fromY: 0, toX: 100, toY: 5000, age: 0, flight: 9, pace: 'gallop', crowd: 5 };
    const spread = RULES.crowd.volley.spreadPx * SUB;
    const three = volleyArrows(arrow);
    expect(three.map((a) => a.toY)).toEqual([5000 - spread, 5000, 5000 + spread]);
    expect(three[1]).toBe(arrow);
    for (const a of three) {
      expect(a).toMatchObject({ side: 1, toX: 100, flight: 9, pace: 'gallop', crowd: 5, age: 0 });
    }
  });
});
