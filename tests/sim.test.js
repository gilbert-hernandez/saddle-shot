import { describe, expect, it } from 'vitest';
import { RULES_VERSION } from '../src/config/rules.js';
import { createState } from '../src/core/engine.js';
import { TICK_CAP, formatReport, percentile, rideState, simulate } from '../src/sim/sim.js';

// `npm run sim` (SS-12): the bot over many seeds. A few seeds here, to check the report's shape.

describe('simulation', () => {
  const report = simulate({ seeds: 3, start: 4 });
  const text = formatReport(report);

  it('reports each day from a fresh start and whole tournaments, with the rules version and seeds', () => {
    expect(report.days.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const d of report.days) {
      expect(d.finishPct).toBeGreaterThanOrEqual(0);
      expect(d.finishPct).toBeLessThanOrEqual(100);
      expect(d.score.p10).toBeLessThanOrEqual(d.score.median);
      expect(d.score.median).toBeLessThanOrEqual(d.score.p90);
    }
    const { endedOn, wonPct } = report.tournaments;
    expect(endedOn).toHaveLength(7);
    expect(endedOn.reduce((a, b) => a + b, 0) + (wonPct * 3) / 100).toBe(3);
    expect(text).toContain(`rules version ${RULES_VERSION}, seeds 4-6 (3)`);
    expect(text.split('\n').filter((line) => /^ {2}[1-7] /.test(line))).toHaveLength(7);
    expect(text).toMatch(/Run score p10 \d+, median \d+, p90 \d+/);
  });

  it('gives the same report for the same seeds', { timeout: 30_000 }, () => {
    expect(formatReport(simulate({ seeds: 3, start: 4 }))).toBe(text);
  });

  it('takes nearest-rank percentiles', () => {
    const values = [5, 1, 4, 2, 3, 6, 7, 8, 9, 10];
    expect([percentile(values, 10), percentile(values, 50), percentile(values, 90)]).toEqual([1, 5, 9]);
    expect(percentile([7], 90)).toBe(7);
    expect(percentile([], 50)).toBe(0);
  });

  it('fails a ride that never ends, naming the day and seed', () => {
    const endless = { objects: [], length: 100_000 };
    expect(() => rideState(createState(77, 2), endless)).toThrow(`Day 2, seed 77`);
    expect(TICK_CAP).toBe(36_000);
  });
});
