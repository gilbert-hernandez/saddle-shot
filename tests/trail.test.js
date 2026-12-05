import { describe, expect, it } from 'vitest';
import { VIEW } from '../src/config/index.js';
import { volleyArrows } from '../src/core/crowd.js';
import { drawnArrowAt, trailPoints } from '../src/view/trail.js';

// SS-18: arrow trails follow the drawn path and never reach back past the release.
/** @type {(age: number) => import('../src/core/bow.js').Arrow} */
const arrow = (age) => ({
  side: /** @type {1} */ (1),
  fromX: 160 * 256,
  fromY: 1000 * 256,
  toX: 300 * 256,
  toY: 1060 * 256,
  age,
  flight: 24,
  pace: /** @type {'trot'} */ ('trot'),
  crowd: 1,
});
const trail = { segments: 4, ticksPerSegment: 2 };

describe('arrow trails (SS-18)', () => {
  it('starts at the arrow, where the arrow itself is drawn', () => {
    expect(trailPoints(arrow(10), 0, trail)[0]).toEqual(drawnArrowAt(arrow(10), 10, 0));
  });

  it('has no trail on the tick it is fired', () => {
    expect(trailPoints(arrow(0), 0, trail)).toHaveLength(1);
  });

  it('reaches back only as far as the release while the arrow is young', () => {
    const points = trailPoints(arrow(3), 0, trail);
    expect(points).toHaveLength(3); // ages 3, 1, then the release
    expect(points.at(-1)).toEqual(drawnArrowAt(arrow(3), 0, 0));
  });

  it('has its full length once the arrow has flown long enough, along its own path', () => {
    const points = trailPoints(arrow(12), 0, trail);
    expect(points).toHaveLength(trail.segments + 1);
    expect(points.map((p) => p.x)).toEqual([12, 10, 8, 6, 4].map((age) => drawnArrowAt(arrow(12), age, 0).x));
    // Flying right: every point behind is further left.
    for (let k = 1; k < points.length; k += 1) expect(points[k].x).toBeLessThan(points[k - 1].x);
  });

  it('gives each arrow of a Royal Volley its own trail', () => {
    const volley = volleyArrows(arrow(12));
    expect(volley.length).toBeGreaterThan(1);
    const firsts = volley.map((a) => trailPoints(a, 0, trail)[1]);
    expect(new Set(firsts.map((p) => p.y)).size).toBe(volley.length);
  });

  it('uses the configured trail by default', () => {
    expect(trailPoints(arrow(60), 0)).toHaveLength(VIEW.juice.trail.segments + 1);
  });
});
