import { describe, expect, it } from 'vitest';
import { RULES_VERSION } from '../src/config/rules.js';
import { createState } from '../src/core/engine.js';
import { playRide } from '../src/core/replay.js';
import { startDay } from '../src/core/tournament.js';
import { TICK_CAP, formatReport, percentile, rideState, rideTournament, simulate } from '../src/sim/sim.js';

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
    // 7 day lines and 7 range lines.
    expect(text.split('\n').filter((line) => /^ {2}[1-7] /.test(line))).toHaveLength(14);
    expect(text).toMatch(/Run score p10 \d+, median \d+, p90 \d+/);
  });

  it("reports each day's Bonus Range (SS-13)", () => {
    expect(report.ranges.map((r) => r.day)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const r of report.ranges) {
      expect(r.finishPct + r.crashPct).toBeLessThanOrEqual(100);
      expect(r.accuracyPct).toBeGreaterThan(0);
      expect(r.points.p10).toBeLessThanOrEqual(r.points.median);
      expect(r.points.median).toBeLessThanOrEqual(r.points.p90);
    }
    expect(text).toContain('Each Bonus Range from a fresh start, at Canter');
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
    // A range whose clock never stops it: its finish line is out of reach and its state never times out.
    const stuck = { ...createState(77, 3, { range: true }), tick: -1_000_000 };
    expect(() => rideState(stuck, endless)).toThrow(`Day 3 range, seed 77`);
    expect(TICK_CAP).toBe(36_000);
  });

  it('records tournaments when asked, without changing them (SS-14)', () => {
    const plain = rideTournament(4);
    const recorded = rideTournament(4, { record: true });
    expect(plain.tournament.recordable).toBe(false);
    expect(recorded.tournament.recordable).toBe(true);
    /** @param {any} d @returns {any} */
    const strip = ({ inputs: _inputs, stats: _stats, range, ...day }) => ({
      ...day,
      ...(range ? { range: strip(range) } : {}),
    });
    expect(recorded.tournament.days.map(strip)).toEqual(plain.tournament.days);
    expect(recorded.tournament.score).toBe(plain.tournament.score);
    // Day 1's recorded inputs replay to the same final state and stats.
    const day1 = recorded.tournament.days[0];
    const replayed = playRide(
      startDay({ ...recorded.tournament, day: 1, stage: 'course', horseshoes: 3, result: null }),
      day1.inputs,
    );
    expect(replayed.state).toEqual(recorded.rides[0].state);
    expect(replayed.stats).toEqual(day1.stats);
  });
});
