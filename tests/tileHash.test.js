import { describe, expect, it } from 'vitest';
import { pick, tileHash } from '../src/view/tileHash.js';

describe('tileHash', () => {
  it('gives the same value for the same inputs', () => {
    expect(tileHash(3, 120)).toBe(tileHash(3, 120));
    expect(tileHash(-4, 7)).toBe(tileHash(-4, 7));
  });

  it('is an unsigned 32-bit integer', () => {
    for (const [a, b] of [
      [0, 0],
      [10, -500],
      [1e6, 3],
    ]) {
      const h = tileHash(a, b);
      expect(Number.isInteger(h) && h >= 0 && h <= 0xffffffff).toBe(true);
    }
  });

  it('makes neighboring tiles differ most of the time, with every variant used', () => {
    let same = 0;
    let pairs = 0;
    const counts = [0, 0, 0, 0];
    for (let row = 0; row < 30; row += 1) {
      for (let col = 0; col < 11; col += 1) {
        const v = pick(col, row, 4);
        counts[v] += 1;
        if (col > 0) {
          pairs += 1;
          if (pick(col - 1, row, 4) === v) same += 1;
        }
      }
    }
    // Random 4-way picks match a neighbor about 1 time in 4.
    expect(same / pairs).toBeLessThan(0.35);
    for (const c of counts) expect(c).toBeGreaterThan(330 / 4 / 2);
  });

  it('picks 0 for a single variant', () => {
    expect(pick(5, 9, 1)).toBe(0);
  });
});
