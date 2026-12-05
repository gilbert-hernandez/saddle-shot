import { describe, expect, it } from 'vitest';
import { RULES } from '../src/config/index.js';
import { swingOffset } from '../src/core/targets.js';
import { facesTrailMirrored, swingFrame } from '../src/view/ObjectsView.js';

const period = RULES.targets.swing.periodTicks;

describe('swinging target frames (SS-17)', () => {
  it('centers each of 4 frames on its point of the swing: middle up, far end, middle back, near end', () => {
    const at = (fraction) => swingFrame(Math.round(period * fraction), 0, 4);
    expect([at(0), at(1 / 4), at(1 / 2), at(3 / 4)]).toEqual([0, 1, 2, 3]);
    // Up the course first: the far end is frame 2 (index 1), where the swing is furthest forward.
    expect(swingOffset(period / 4, 0)).toBeGreaterThan(0);
    expect(swingOffset((3 * period) / 4, 0)).toBeLessThan(0);
  });

  it('switches frames halfway between those points and wraps back to the first', () => {
    expect(swingFrame(period / 8 - 1, 0, 4)).toBe(0);
    expect(swingFrame(period / 8, 0, 4)).toBe(1);
    expect(swingFrame(period - 1, 0, 4)).toBe(0);
  });

  it('shows every frame for the same share of the swing, offset by the phase', () => {
    const counts = [0, 0, 0, 0];
    for (let tick = 0; tick < period; tick += 1) counts[swingFrame(tick, 0, 4)] += 1;
    expect(counts).toEqual([period / 4, period / 4, period / 4, period / 4]);
    expect(swingFrame(0, period / 4, 4)).toBe(1);
  });
});

describe('verge objects face the trail (SS-17)', () => {
  it('mirrors a herald on the left-hand verge only', () => {
    expect(facesTrailMirrored({ kind: 'herald', col: 1 })).toBe(true);
    expect(facesTrailMirrored({ kind: 'herald', col: 9 })).toBe(false);
  });

  it('leaves kinds drawn facing the viewer alone', () => {
    expect(facesTrailMirrored({ kind: 'spectator', col: 1 })).toBe(false);
    expect(facesTrailMirrored({ kind: 'banner', col: 1 })).toBe(false);
  });
});
