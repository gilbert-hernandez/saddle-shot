import { describe, expect, it } from 'vitest';
import { RULES, RULES_VERSION } from '../../src/config/rules.js';
import { createState } from '../../src/core/engine.js';
import { createTournament, endDay, runScore, startDay } from '../../src/core/tournament.js';
import { deepFreeze } from './helpers.js';

// SS-12: the tournament carries horseshoes and the run score between days and decides the result.

/**
 * The settled end of the tournament's current day.
 * @param {import('../../src/core/tournament.js').Tournament} t
 * @param {{score?: number, crashes?: number, lost?: boolean}} [how]
 */
function dayEnd(t, { score = 0, crashes = 0, lost = false } = {}) {
  const state = startDay(t);
  return { ...state, score, horseshoes: lost ? 0 : state.horseshoes - crashes, finished: !lost, over: lost };
}

/** Finish every day from the tournament's current one with `score` each and no crash. */
function finishAll(t, score) {
  let out = t;
  while (out.result === null) out = endDay(out, dayEnd(out, { score }));
  return out;
}

describe('tournament', () => {
  it('starts at Day 1 with the starting horseshoes, no score and no result', () => {
    expect(createTournament(42)).toEqual({
      rulesVersion: RULES_VERSION,
      seed: 42,
      day: 1,
      horseshoes: RULES.horseshoes.start,
      score: 0,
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

  it('carries horseshoes: one crash then a finish starts the next day with one fewer', () => {
    const t = endDay(createTournament(1), dayEnd(createTournament(1), { score: 90, crashes: 1 }));
    expect(t).toMatchObject({ day: 2, horseshoes: 2, score: 90, result: null });
    expect(t.days).toEqual([{ day: 1, score: 90, finished: true, clean: false, bonus: 0, horseshoes: 2 }]);
  });

  it('gives a horseshoe for a clean course, up to the cap', () => {
    const t = endDay(createTournament(1), dayEnd(createTournament(1), { score: 140 }));
    expect(t).toMatchObject({ day: 2, horseshoes: 4 });
    expect(t.days[0]).toMatchObject({ clean: true, bonus: 1 });
    const full = { ...createTournament(1), day: 3, horseshoes: RULES.horseshoes.max };
    const after = endDay(full, dayEnd(full));
    expect(after.horseshoes).toBe(RULES.horseshoes.max);
    expect(after.days[0]).toMatchObject({ clean: true, bonus: 0, horseshoes: RULES.horseshoes.max });
    expect(RULES.horseshoes.max).toBe(5);
  });

  it('carries the run score, and each day starts from a day score of 0', () => {
    const t = endDay(createTournament(1), dayEnd(createTournament(1), { score: 140 }));
    const day2 = startDay(t);
    expect(day2.score).toBe(0);
    // A penalty can't take a score below 0, so earlier days' points are safe.
    expect(runScore(t, day2)).toBe(140);
    expect(runScore(t, { score: 60 })).toBe(200);
    expect(endDay(t, dayEnd(t, { score: 60 })).score).toBe(200);
  });

  it('starts each day with a full quiver and an empty crowd meter', () => {
    const end = { ...dayEnd(createTournament(1)), quiver: 3 };
    const t = endDay(createTournament(1), end);
    const day2 = startDay(t);
    expect(day2.quiver).toBe(RULES.quiver.start);
    expect(day2.crowd.meter).toBe(0);
    expect(day2.rider.pace).toBe('trot');
  });

  it('loses the run on the day the last horseshoe goes, and starts no more days', () => {
    const t = endDay(createTournament(1), dayEnd(createTournament(1), { score: 140 }));
    const lost = endDay(t, dayEnd(t, { score: 30, lost: true }));
    expect(lost).toMatchObject({ day: 2, horseshoes: 0, score: 170, result: 'lost' });
    expect(lost.days[1]).toEqual({ day: 2, score: 30, finished: false, clean: false, bonus: 0, horseshoes: 0 });
    expect(() => startDay(lost)).toThrow('over (lost)');
    expect(() => endDay(lost, dayEnd(t))).toThrow('over (lost)');
  });

  it('wins the run by finishing Day 7, with 7 day records that add up to the run score', () => {
    const won = finishAll(createTournament(9), 25);
    expect(won).toMatchObject({ day: 7, result: 'won', score: 175, horseshoes: RULES.horseshoes.max });
    expect(won.days.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(won.days.reduce((sum, d) => sum + d.score, 0)).toBe(won.score);
    expect(() => startDay(won)).toThrow('over (won)');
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
    endDay(t, end);
    expect(t).toEqual(before);
    expect(JSON.parse(JSON.stringify(endDay(t, end)))).toEqual(endDay(t, end));
  });
});
