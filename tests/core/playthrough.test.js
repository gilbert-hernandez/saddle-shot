import { describe, expect, it } from 'vitest';
import { courseFor } from '../../src/core/course.js';
import { RULES } from '../../src/config/rules.js';
import { createState, step } from '../../src/core/engine.js';
import { tileKey } from '../../src/core/obstacles.js';
import { autopilot } from '../../src/sim/autopilot.js';
import { rideTournament } from '../../src/sim/sim.js';

// SS-9: whole Day 1 courses, with obstacles, targets, the bow, the quiver, pickups and horseshoes
// all in play at once, and the crowd (SS-10). SS-11: Days 2-7 too, for the special targets. The
// seeds are fixed, so the results are too.

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
/** Seeds for each later day. */
const LATER_SEEDS = [1, 2, 3];
/** Ten minutes of ticks: far more than any run needs. */
const CAP = 36_000;

/** @param {number} day @param {number} seed */
function playDay(day, seed) {
  const course = courseFor(day, seed);
  let state = createState(seed, day);
  /** @type {import('../../src/core/engine.js').Event[]} */
  const events = [];
  /** Ticks where the meter left 0..full, or the score moved by other than its hits and penalties. */
  const broken = [];
  // Run until the end and until every arrow has landed and every target is settled.
  for (let i = 0; i < CAP; i += 1) {
    const before = state.score;
    const out = step(state, autopilot(state, course), course);
    state = out.state;
    events.push(...out.events);
    const { meter } = state.crowd;
    const moved = out.events.reduce(
      (sum, e) => sum + (e.type === 'targetHit' ? e.points : e.type === 'penaltyHit' ? -e.points : 0),
      0,
    );
    if (meter < 0 || meter > RULES.crowd.full || state.score - before !== moved) broken.push(state.tick);
    if ((state.finished || (state.over && state.rider.crash === 0)) && state.arrows.length === 0) break;
  }
  return { course, state, events, broken };
}

const day1 = SEEDS.map((seed) => ({ day: 1, seed, ...playDay(1, seed) }));
const later = [2, 3, 4, 5, 6, 7].flatMap((day) => LATER_SEEDS.map((seed) => ({ day, seed, ...playDay(day, seed) })));
const runs = [...day1, ...later];
// Over every ride: with boxes fitted to the art (SS-18) the test bot can get through Day 1 clean.
const count = (type) => runs.reduce((n, r) => n + r.events.filter((e) => e.type === type).length, 0);

describe('whole-course playthroughs', () => {
  it('ends every run, finished or out of horseshoes', () => {
    for (const { state } of runs) {
      expect(state.finished || state.over).toBe(true);
      expect(state.finished && state.over).toBe(false);
    }
  });

  it('uses every system across the seeds: crashes, pickups, hits, misses and finishes', () => {
    expect(count('crashed')).toBeGreaterThan(0);
    expect(count('pickedUp')).toBeGreaterThan(0);
    expect(count('fired')).toBeGreaterThan(0);
    expect(count('targetHit')).toBeGreaterThan(0);
    expect(count('targetMissed')).toBeGreaterThan(0);
    expect(count('finished')).toBeGreaterThan(0);
  });

  it('settles every target of a finished course as hit or missed, never both', () => {
    for (const { course, state } of runs.filter((r) => r.state.finished)) {
      const keys = course.objects.filter((o) => o.category === 'target').map(tileKey);
      const hit = new Set(state.targetsHit);
      const missed = new Set(state.targetsMissed);
      for (const key of keys) expect(hit.has(key) !== missed.has(key)).toBe(true);
    }
  });

  it('scores exactly the points of its hits, less what penalty objects took', () => {
    for (const { state, events } of runs) {
      /** @param {string} type */
      const sum = (type) =>
        events.filter((e) => e.type === type).reduce((n, e) => n + /** @type {any} */ (e).points, 0);
      expect(state.score).toBe(sum('targetHit') - sum('penaltyHit'));
    }
  });

  it('keeps the crowd meter in range and every score change accounted for, every tick (SS-10)', () => {
    // The autopilot aims loosely, so the meter stays low here;
    // crowdEngine.test.js covers build-up and the volley.
    for (const { broken } of runs) expect(broken).toEqual([]);
  });

  it('hits every kind of special target across Days 2-7, leading the moving ones (SS-11)', () => {
    const kinds = new Set(later.flatMap((r) => r.events.filter((e) => e.type === 'targetHit').map((e) => e.kind)));
    for (const kind of ['pennant', 'targetSwing', 'targetCart', 'targetCarried'])
      expect(kinds.has(kind), kind).toBe(true);
  });

  it('takes Day 1 60-120 s at Trot with no crashes', () => {
    for (const seed of SEEDS) {
      const course = courseFor(1, seed);
      let state = createState(seed, 1);
      state = { ...state, rider: { ...state.rider, safe: 1_000_000 } };
      let ticks = 0;
      while (!state.finished && ticks < CAP) {
        state = step(state, 0, course).state;
        ticks += 1;
      }
      expect(state.finished).toBe(true);
      expect(ticks).toBeGreaterThanOrEqual(60 * 60);
      expect(ticks).toBeLessThanOrEqual(120 * 60);
    }
  });
});

describe('whole tournaments (SS-12)', () => {
  // The bot is simple and rarely gets past Day 2; these seeds reach it, so a day is carried over.
  const tournaments = [4, 6, 11].map((seed) => rideTournament(seed));

  it('ends every tournament won or lost, with a record for each day ridden in order', () => {
    for (const { tournament, rides } of tournaments) {
      expect(['won', 'lost']).toContain(tournament.result);
      expect(tournament.days.map((d) => d.day)).toEqual(rides.map((_, i) => i + 1));
      expect(tournament.days.length).toBe(tournament.result === 'won' ? 7 : tournament.day);
    }
  });

  it('keeps the run score the sum of the day scores and range points, and horseshoes within the cap', () => {
    for (const { tournament, rides, ranges } of tournaments) {
      const dayScores = rides.reduce((sum, r) => sum + r.state.score, 0);
      const rangePoints = tournament.days.reduce((sum, d) => sum + (d.range?.points ?? 0), 0);
      expect(tournament.score).toBe(dayScores + rangePoints);
      expect(ranges).toHaveLength(tournament.days.filter((d) => d.finished).length);
      for (const day of tournament.days) expect(day.horseshoes).toBeLessThanOrEqual(RULES.horseshoes.max);
    }
  });

  it('rides Bonus Ranges at Canter without ever losing a horseshoe (SS-13)', () => {
    const all = tournaments.flatMap((t) => t.ranges);
    expect(all.length).toBeGreaterThan(0);
    for (const { state } of all) {
      expect(state.range).toBe(true);
      expect(state.finished || state.over).toBe(true);
    }
    for (const { tournament, ranges } of tournaments) {
      ranges.forEach((r, i) => expect(r.state.horseshoes).toBe(tournament.days[i].horseshoes));
    }
    expect(all.some((r) => r.state.finished)).toBe(true);
  });

  it('starts each day with the horseshoes the day before left', () => {
    for (const { tournament, rides } of tournaments) {
      for (let i = 1; i < rides.length; i += 1) {
        expect(rides[i].state.horseshoes + rides[i].crashes).toBe(tournament.days[i - 1].horseshoes);
      }
    }
  });
});
