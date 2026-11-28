import { describe, expect, it } from 'vitest';
import { nextInt, nextUint32, seedRng } from '../../src/core/rng.js';
import { createState } from '../../src/core/engine.js';

function draws(seed, n, count) {
  let rng = seedRng(seed);
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const d = nextInt(rng, n);
    rng = d.rng;
    out.push(d.value);
  }
  return out;
}

describe('seeded RNG', () => {
  it('repeats the same sequence for the same seed', () => {
    expect(draws(42, 7, 1000)).toEqual(draws(42, 7, 1000));
  });

  it('gives different sequences for different seeds', () => {
    expect(draws(42, 1000, 20)).not.toEqual(draws(43, 1000, 20));
  });

  it('keeps nextInt within [0, n) and uses the whole range', () => {
    const values = draws(7, 6, 1000);
    expect(values.every((v) => Number.isInteger(v) && v >= 0 && v < 6)).toBe(true);
    expect(new Set(values).size).toBe(6);
  });

  it('returns unsigned 32-bit integers', () => {
    let rng = seedRng(0);
    for (let i = 0; i < 100; i += 1) {
      const d = nextUint32(rng);
      expect(d.value >>> 0).toBe(d.value);
      rng = d.rng;
    }
  });

  it.each([-1, 1.5, 0x100000000, Number.NaN, '5'])('rejects seed %s', (seed) => {
    expect(() => seedRng(/** @type {number} */ (seed))).toThrow(/Seed must be an unsigned 32-bit integer/);
    expect(() => createState(/** @type {number} */ (seed))).toThrow(String(seed));
  });

  it('stores the seed as the run state RNG, so different seeds differ', () => {
    expect(createState(1).rng).not.toBe(createState(2).rng);
  });
});
