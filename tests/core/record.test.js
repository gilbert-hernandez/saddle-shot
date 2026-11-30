import { describe, expect, it } from 'vitest';
import { REPLAY } from '../../src/config/records.js';
import { RULES_VERSION } from '../../src/config/rules.js';
import { runRecord, validateRecord, verifyRecord } from '../../src/core/record.js';
import { createRideStats } from '../../src/core/stats.js';
import { createTournament, endDay, endRange, startDay, startRange } from '../../src/core/tournament.js';
import { rideTournament } from '../../src/sim/sim.js';

// Run records (SS-14): built from a finished, recordable tournament, checked for shape, and verified
// by replaying them. The bot never wins (it reaches Day 3 at best), so the seven-day shape is checked
// on a tournament built by hand, and verification on real bot runs.

const VERSION = '0.1.5';
const stats = (hits = 1) => ({
  ...createRideStats(),
  landed: hits + 1,
  hits,
  bullseyes: hits,
  crowdPeak: 2,
  paceBonus: 3,
});

/** A won run built from hand-made settled states, every ride with 10 ticks of inputs. */
function wonTournament() {
  let t = createTournament(9);
  while (t.result === null) {
    if (t.stage === 'course')
      t = endDay(t, { ...startDay(t), score: 50, finished: true }, { inputs: [[0, 10]], stats: stats() });
    else t = endRange(t, { ...startRange(t), score: 20, finished: true }, { inputs: [[0, 10]], stats: stats(2) });
  }
  return t;
}

/** The bot's recorded run on seed 4: lost on Day 2 after Day 1's range. */
const lost = rideTournament(4, { record: true }).tournament;
const lostRecord = /** @type {import('../../src/core/record.js').RunRecord} */ (runRecord(lost, VERSION));
const clone = () => structuredClone(lostRecord);

describe('runRecord', () => {
  it('records a won run: seven days, each with its range, and totals that add up', () => {
    const record = runRecord(wonTournament(), VERSION);
    expect(record).not.toBeNull();
    if (!record) return;
    expect(record).toMatchObject({
      format: REPLAY.format,
      recordVersion: 1,
      gameVersion: VERSION,
      rulesVersion: RULES_VERSION,
      seed: 9,
      result: 'won',
    });
    expect(record.days).toHaveLength(7);
    for (const d of record.days) expect(d.range).toMatchObject({ score: 20, finished: true, bonus: 200, points: 220 });
    expect(record.score).toBe(7 * (50 + 220));
    expect(record.ticks).toBe(14 * 10);
    expect(record.totals).toEqual({
      days: 7,
      landed: 7 * 2 + 7 * 3,
      hits: 7 + 14,
      bullseyes: 21,
      deadCenters: 0,
      crowdPeak: 2,
      paceBonus: 42,
      accuracy: 60,
    });
    expect(Object.keys(record).sort()).toEqual([
      'days',
      'format',
      'gameVersion',
      'recordVersion',
      'result',
      'rulesVersion',
      'score',
      'seed',
      'ticks',
      'totals',
    ]);
    expect(() => validateRecord(record)).not.toThrow();
  });

  it('records a lost run whose last day has no range', () => {
    expect(lostRecord.result).toBe('lost');
    expect(lostRecord.days.length).toBeGreaterThanOrEqual(2);
    expect(lostRecord.days.at(-1)?.range).toBeUndefined();
    expect(lostRecord.days[0].range).toBeDefined();
    expect(lostRecord.score).toBe(lost.score);
    expect(JSON.parse(JSON.stringify(lostRecord))).toEqual(lostRecord);
  });

  it('gives nothing for a run that goes on or that is not recordable', () => {
    expect(runRecord(createTournament(1), VERSION)).toBeNull();
    expect(runRecord(rideTournament(4).tournament, VERSION)).toBeNull();
  });
});

describe('validateRecord', () => {
  it.each([
    ['not an object', () => 5, 'not an object'],
    ['format', (r) => ({ ...r, format: 'other' }), 'format must be'],
    ['record version', (r) => ({ ...r, recordVersion: 2 }), 'recordVersion must be 1'],
    ['seed', (r) => ({ ...r, seed: -1 }), 'seed must be'],
    ['mask', (r) => ((r.days[0].inputs[0][0] = 128), r), 'day 1 course input 0 has an invalid mask: 128'],
    ['tick count', (r) => ((r.days[0].inputs[0][1] = 0), r), 'invalid tick count: 0'],
    ['too many ticks', (r) => ((r.days[0].inputs = [[0, REPLAY.maxRideTicks + 1]]), r), 'more than the 36000'],
    ['days out of order', (r) => ((r.days[1].day = 3), r), 'day 2 must be Day 2'],
    ['unknown field', (r) => ({ ...r, player: 'x' }), 'unknown field "player"'],
    ['stats', (r) => ((r.days[0].stats.hits = 'x'), r), 'stats.hits must be a whole number'],
  ])('rejects a bad %s', (_name, edit, message) => {
    expect(() => validateRecord(edit(clone()))).toThrow(message);
  });
});

describe('verifyRecord', () => {
  it('passes an honest record with a per-day breakdown', () => {
    const verdict = verifyRecord(lostRecord);
    expect(verdict).toMatchObject({ ok: true });
    expect(verdict.breakdown).toHaveLength(lostRecord.days.length + 1);
    expect(verdict.breakdown.at(-1)).toContain(`score ${lostRecord.score}`);
  });

  it('names a raised run score', () => {
    const r = clone();
    r.score += 100;
    expect(verifyRecord(r).difference).toBe(
      `run score: claimed ${lostRecord.score + 100}, recomputed ${lostRecord.score}`,
    );
  });

  it("names Day 1's course score when its inputs were edited", () => {
    const r = clone();
    // Never draw the bow: the steering is the same, but none of the bot's shots happen.
    r.days[0].inputs = r.days[0].inputs.map(([mask, ticks]) => [mask & ~48, ticks]);
    expect(verifyRecord(r).difference).toMatch(/^Day 1 course (score|finished|clean|horseshoes|stats\.\w+): claimed/);
  });

  it("says when a course's inputs stop before it ends", () => {
    const r = clone();
    r.days[0].inputs = [[0, 60]];
    expect(verifyRecord(r).difference).toBe("Day 1 course didn't end when its inputs ran out");
  });

  it('refuses a range claimed after the day that lost the run, and an extra day', () => {
    const last = lostRecord.days.length - 1;
    const withRange = clone();
    withRange.days[last].range = structuredClone(lostRecord.days[0].range);
    expect(verifyRecord(withRange).difference).toContain(
      `range can't have been ridden: the run was lost on Day ${last + 1}`,
    );
    const extra = clone();
    extra.days.push({ ...structuredClone(lostRecord.days[0]), day: last + 2 });
    delete extra.days[last + 1].range;
    expect(verifyRecord(extra).difference).toContain('the run was already lost');
  });

  it('refuses another rules version before replaying', () => {
    expect(verifyRecord({ ...clone(), rulesVersion: 5 }).difference).toBe(
      `the record is for rules version 5; this build plays ${RULES_VERSION}, so it can't verify it`,
    );
  });

  it('refuses a malformed record with its message', () => {
    expect(verifyRecord({ format: 'nope' })).toMatchObject({
      ok: false,
      difference: expect.stringContaining('Invalid run record'),
    });
  });
});
