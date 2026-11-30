import { describe, expect, it } from 'vitest';
import { RULES, RULES_VERSION } from '../../src/config/rules.js';
import { createState } from '../../src/core/engine.js';
import { createTournament, endDay, endRange, runScore, startDay, startRange } from '../../src/core/tournament.js';
import { deepFreeze } from './helpers.js';

// SS-12: the tournament carries horseshoes and the run score between days and decides the result.
// SS-13: a finished course is followed by its Bonus Range, whose points join the run score.

/**
 * The settled end of the tournament's current day.
 * @param {import('../../src/core/tournament.js').Tournament} t
 * @param {{score?: number, crashes?: number, lost?: boolean}} [how]
 */
function dayEnd(t, { score = 0, crashes = 0, lost = false } = {}) {
  const state = startDay(t);
  return { ...state, score, horseshoes: lost ? 0 : state.horseshoes - crashes, finished: !lost, over: lost };
}

/**
 * The settled end of the tournament's current Bonus Range.
 * @param {import('../../src/core/tournament.js').Tournament} t
 * @param {{score?: number, how?: 'finished' | 'crashed' | 'timeUp'}} [options]
 */
function rangeEnd(t, { score = 0, how = 'finished' } = {}) {
  const state = startRange(t);
  if (how === 'finished') return { ...state, score, finished: true };
  return { ...state, score, over: true, ...(how === 'timeUp' ? { timeUp: /** @type {true} */ (true) } : {}) };
}

/** End the current course with `score` and no crash, then its range with `range` points of hits. */
function ride(t, score, range = 0, how = /** @type {'finished' | 'crashed' | 'timeUp'} */ ('crashed')) {
  const after = endDay(t, dayEnd(t, { score }));
  return endRange(after, rangeEnd(after, { score: range, how }));
}

/** Ride every day from the tournament's current one with `score` each, no crash and crashed ranges of `range`. */
function finishAll(t, score, range = 0) {
  let out = t;
  while (out.result === null) out = ride(out, score, range);
  return out;
}

describe('tournament', () => {
  it('starts at Day 1 with the starting horseshoes, no score and no result', () => {
    expect(createTournament(42)).toEqual({
      rulesVersion: RULES_VERSION,
      seed: 42,
      day: 1,
      stage: 'course',
      horseshoes: RULES.horseshoes.start,
      score: 0,
      recordable: true,
      days: [],
      result: null,
    });
    expect(() => createTournament(-1)).toThrow('got -1');
  });

  it("starts each day as the engine's run of that day on the run seed, with the carried horseshoes", () => {
    const t = { ...createTournament(42), day: 4, horseshoes: 2, score: 300 };
    expect(startDay(t)).toEqual(createState(42, 4, { horseshoes: 2 }));
    // Day 1 is the same as a single run of Day 1.
    expect(startDay(createTournament(42))).toEqual(createState(42, 1));
  });

  it('carries horseshoes: one crash then a finish leaves one fewer for the range and the next day', () => {
    const t = endDay(createTournament(1), dayEnd(createTournament(1), { score: 90, crashes: 1 }));
    expect(t).toMatchObject({ day: 1, stage: 'range', horseshoes: 2, score: 90, result: null });
    expect(t.days).toEqual([{ day: 1, score: 90, finished: true, clean: false, bonus: 0, horseshoes: 2 }]);
    const next = endRange(t, rangeEnd(t));
    expect(next).toMatchObject({ day: 2, stage: 'course', horseshoes: 2 });
    expect(startDay(next).horseshoes).toBe(2);
  });

  it('gives a horseshoe for a clean course, up to the cap', () => {
    const t = endDay(createTournament(1), dayEnd(createTournament(1), { score: 140 }));
    expect(t).toMatchObject({ day: 1, stage: 'range', horseshoes: 4 });
    expect(t.days[0]).toMatchObject({ clean: true, bonus: 1 });
    const full = { ...createTournament(1), day: 3, horseshoes: RULES.horseshoes.max };
    const after = endDay(full, dayEnd(full));
    expect(after.horseshoes).toBe(RULES.horseshoes.max);
    expect(after.days[0]).toMatchObject({ clean: true, bonus: 0, horseshoes: RULES.horseshoes.max });
    expect(RULES.horseshoes.max).toBe(5);
  });

  it('carries the run score, with range points, and each day starts from a day score of 0', () => {
    const t = ride(createTournament(1), 140, 85);
    const day2 = startDay(t);
    expect(day2.score).toBe(0);
    // A penalty can't take a score below 0, so earlier days' and ranges' points are safe.
    expect(runScore(t, day2)).toBe(225);
    expect(runScore(t, { score: 60 })).toBe(285);
    expect(endDay(t, dayEnd(t, { score: 60 })).score).toBe(285);
  });

  it('starts each day and each range with a full quiver, an empty crowd meter and at Trot', () => {
    const end = {
      ...dayEnd(createTournament(1)),
      quiver: 3,
      crowd: { ...dayEnd(createTournament(1)).crowd, meter: 9 },
    };
    const t = endDay(createTournament(1), end);
    const range = startRange(t);
    expect(range.range).toBe(true);
    expect(range.quiver).toBe(RULES.quiver.start);
    expect(range.crowd.meter).toBe(0);
    expect(range.score).toBe(0);
    expect(range.rider.pace).toBe('trot');
    const rangeOver = { ...rangeEnd(t), quiver: 2 };
    const day2 = startDay(endRange(t, rangeOver));
    expect(day2.quiver).toBe(RULES.quiver.start);
    expect(day2.crowd.meter).toBe(0);
    expect(day2.rider.pace).toBe('trot');
  });

  it("starts a range as the engine's range run of the day, with the run's horseshoes", () => {
    const t = endDay(createTournament(42), dayEnd(createTournament(42), { crashes: 2 }));
    expect(startRange(t)).toEqual(createState(42, 1, { horseshoes: 1, range: true }));
    expect(() => startDay(t)).toThrow('Day 1 is at its range, not its course');
    expect(() => startRange(createTournament(42))).toThrow('Day 1 is at its course, not its range');
  });

  it('adds range points apart from the day score: finished ranges get the finishing bonus', () => {
    const t = endDay(createTournament(1), dayEnd(createTournament(1), { score: 140 }));
    const finished = endRange(t, rangeEnd(t, { score: 85 }));
    expect(finished.score).toBe(140 + 85 + RULES.range.finishBonus);
    expect(finished.days[0]).toMatchObject({ score: 140 });
    expect(finished.days[0].range).toEqual({ score: 85, finished: true, timeUp: false, bonus: 200, points: 285 });
    expect(RULES.range.finishBonus).toBe(200);
    const timedOut = endRange(t, rangeEnd(t, { score: 85, how: 'timeUp' }));
    expect(timedOut.days[0].range).toEqual({ score: 85, finished: false, timeUp: true, bonus: 0, points: 85 });
    expect(timedOut.score).toBe(225);
    const crashed = endRange(t, rangeEnd(t, { score: 40, how: 'crashed' }));
    expect(crashed.days[0].range).toEqual({ score: 40, finished: false, timeUp: false, bonus: 0, points: 40 });
  });

  it('never lets a range change horseshoes or take a course state', () => {
    const t = endDay(createTournament(1), dayEnd(createTournament(1)));
    expect(() => endRange(t, { ...rangeEnd(t), horseshoes: t.horseshoes - 1 })).toThrow("can't change horseshoes");
    expect(() => endRange(t, { ...dayEnd(createTournament(1)), range: undefined })).toThrow('got a course');
    expect(() => endDay(createTournament(1), { ...dayEnd(createTournament(1)), range: true })).toThrow('got a range');
    expect(() => endRange(t, startRange(t))).toThrow('not ended');
    const noRecord = { ...t, days: [] };
    expect(() => endRange(noRecord, rangeEnd(noRecord))).toThrow('no course record');
  });

  it('loses the run on the day the last horseshoe goes, with no range, and starts no more days', () => {
    const t = ride(createTournament(1), 140);
    const lost = endDay(t, dayEnd(t, { score: 30, lost: true }));
    expect(lost).toMatchObject({ day: 2, horseshoes: 0, score: 170, result: 'lost' });
    expect(lost.days[1]).toEqual({ day: 2, score: 30, finished: false, clean: false, bonus: 0, horseshoes: 0 });
    expect(() => startDay(lost)).toThrow('over (lost)');
    expect(() => startRange(lost)).toThrow('over (lost)');
    expect(() => endDay(lost, dayEnd(t))).toThrow('over (lost)');
  });

  it("wins the run when Day 7's range ends, with 7 day records and ranges that add up to the run score", () => {
    const won = finishAll(createTournament(9), 25, 10);
    expect(won).toMatchObject({ day: 7, result: 'won', score: 245, horseshoes: RULES.horseshoes.max });
    expect(won.days.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(won.days.reduce((sum, d) => sum + d.score + (d.range?.points ?? 0), 0)).toBe(won.score);
    expect(won.days.every((d) => d.range !== undefined)).toBe(true);
    expect(() => startDay(won)).toThrow('over (won)');
    expect(() => startRange(won)).toThrow('over (won)');
  });

  it("is not won when Day 7's course is finished, only after its range, however the range ends", () => {
    let t = createTournament(9);
    while (t.day < 7) t = ride(t, 25);
    const course7 = endDay(t, dayEnd(t, { score: 25 }));
    expect(course7).toMatchObject({ day: 7, stage: 'range', result: null });
    for (const how of /** @type {const} */ (['finished', 'crashed', 'timeUp'])) {
      expect(endRange(course7, rangeEnd(course7, { how })).result, how).toBe('won');
    }
  });

  it('refuses a day that has not ended, or a state from another day', () => {
    const t = createTournament(1);
    expect(() => endDay(t, startDay(t))).toThrow('not ended');
    const flying = { ...dayEnd(t), arrows: [/** @type {any} */ ({})] };
    expect(() => endDay(t, flying)).toThrow('not ended');
    expect(() => endDay(t, { ...dayEnd(t), day: 2 })).toThrow('Day 1 state, got Day 2');
  });

  it('never changes the tournament or state it is given', () => {
    const t = deepFreeze(createTournament(5));
    const end = deepFreeze(dayEnd(t, { score: 12 }));
    const before = structuredClone(t);
    const atRange = deepFreeze(endDay(t, end));
    expect(t).toEqual(before);
    expect(JSON.parse(JSON.stringify(atRange))).toEqual(atRange);
    const rangeBefore = structuredClone(atRange);
    const next = endRange(atRange, deepFreeze(rangeEnd(atRange, { score: 7 })));
    expect(atRange).toEqual(rangeBefore);
    expect(JSON.parse(JSON.stringify(next))).toEqual(next);
  });

  it("keeps each ride's inputs and stats on its record, copied (SS-14)", () => {
    const stats = { landed: 4, hits: 3, bullseyes: 1, deadCenters: 0, crowdPeak: 2, paceBonus: 6 };
    const inputs = [
      [0, 30],
      [16, 12],
    ];
    const t = createTournament(5);
    const atRange = endDay(t, dayEnd(t, { score: 12 }), { inputs, stats });
    inputs.push([0, 1]);
    stats.hits = 99;
    expect(atRange.days[0]).toMatchObject({
      inputs: [
        [0, 30],
        [16, 12],
      ],
      stats: { hits: 3 },
    });
    const rangeStats = { ...stats, hits: 1 };
    const next = endRange(atRange, rangeEnd(atRange, { score: 7 }), { inputs: [[0, 5]], stats: rangeStats });
    expect(next.days[0].range).toMatchObject({ inputs: [[0, 5]], stats: { hits: 1 } });
    expect(next.recordable).toBe(true);
  });

  it('stops being recordable for good once a ride ends without its inputs (SS-14)', () => {
    const rideOf = {
      inputs: [[0, 1]],
      stats: { landed: 0, hits: 0, bullseyes: 0, deadCenters: 0, crowdPeak: 1, paceBonus: 0 },
    };
    let t = createTournament(5);
    t = endDay(t, dayEnd(t), rideOf);
    t = endRange(t, rangeEnd(t), rideOf);
    expect(t.recordable).toBe(true);
    t = endDay(t, dayEnd(t));
    expect(t.recordable).toBe(false);
    expect(t.days[1]).not.toHaveProperty('inputs');
    t = endRange(t, rangeEnd(t), rideOf);
    t = endDay(t, dayEnd(t), rideOf);
    expect(t.recordable).toBe(false);
  });

  it('never changes the ride it is given (SS-14)', () => {
    const t = deepFreeze(createTournament(5));
    const ride = deepFreeze({
      inputs: [[0, 3]],
      stats: { landed: 0, hits: 0, bullseyes: 0, deadCenters: 0, crowdPeak: 1, paceBonus: 0 },
    });
    expect(() => endDay(t, dayEnd(t), ride)).not.toThrow();
  });
});
