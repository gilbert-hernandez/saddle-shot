import { describe, expect, it } from 'vitest';
import { RULES_VERSION } from '../src/config/rules.js';
import { createState } from '../src/core/engine.js';
import { playRide } from '../src/core/replay.js';
import { hashJson } from '../src/core/hash.js';
import { createTournament, startDay } from '../src/core/tournament.js';
import { BALANCE } from '../src/config/balance.js';
import { TICK_CAP, formatReport, percentile, rideDay, rideState, rideTournament, simulate } from '../src/sim/sim.js';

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

// SS-18: the test bot is pinned. The whole-course tests and the stored run records ride it, so the
// balancing bot must never change how it rides. These hashes of its inputs change only with the
// rules: update them in a commit that changes rules (bumping RULES_VERSION), never in one that
// changes src/sim/autopilot.js.
describe('the test bot', () => {
  it('rides exactly as before for these rules', () => {
    const hashes = [];
    for (const day of [1, 5]) {
      for (const seed of [1, 2]) {
        const ride = rideState(startDay({ ...createTournament(seed), day }), undefined, { record: true });
        hashes.push(hashJson(ride.ride?.inputs));
      }
    }
    expect({ rulesVersion: RULES_VERSION, hashes }).toEqual({
      rulesVersion: 6,
      hashes: [4270544479, 4123078859, 3484508359, 2972711418],
    });
  });
});

// SS-18: the balancing bot the sim rides.
describe('the balancing bot', () => {
  const report = simulate({ seeds: 2, start: 4 });
  const text = formatReport(report);

  it('rides Day 1 at Trot at least as well as the test bot', { timeout: 60_000 }, () => {
    const seeds = Array.from({ length: 20 }, (_, i) => i + 1);
    const sum = (skill) => {
      const rides = seeds.map((seed) => rideDay(1, seed, { skill }));
      return {
        finished: rides.filter((r) => r.state.finished).length,
        crashes: rides.reduce((n, r) => n + r.crashes, 0),
      };
    };
    const test = sum('test');
    const player = sum('player');
    expect(player.finished).toBeGreaterThanOrEqual(test.finished);
    expect(player.crashes).toBeLessThanOrEqual(test.crashes);
  });

  it('only presses keys: its rides replay from their inputs', () => {
    const start = startDay({ ...createTournament(7), day: 4 });
    const ride = rideState(start, undefined, { record: true, skill: 'player', pace: 'canter' });
    const { state } = playRide(start, ride.ride?.inputs ?? []);
    expect(state).toEqual(ride.state);
  });

  it('rides each day at its reference pace in the sim, and the report shows pace and time', () => {
    expect(BALANCE.referencePace[0]).toBe('trot');
    expect(BALANCE.referencePace[6]).toBe('canter');
    expect(report.days.map((d) => d.pace)).toEqual(BALANCE.referencePace);
    for (const d of report.days) {
      if (d.finishPct > 0) expect(d.seconds).toBeGreaterThan(0);
      else expect(d.seconds).toBeNull();
    }
    expect(text).toContain('Day  Pace    Finish  Time');
    expect(text).toMatch(/^ {2}1 {2}trot {4}/m);
    expect(text).toMatch(/^ {2}7 {2}canter/m);
  });

  it('shows a dash for the time of a day with no finished ride', () => {
    const none = { ...report, days: report.days.map((d) => ({ ...d, finishPct: 0, seconds: null })) };
    const line = formatReport(none)
      .split('\n')
      .find((l) => /^ {2}1 {2}trot/.test(l));
    expect(line).toMatch(/0% {5}- /);
  });
});
