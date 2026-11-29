import { describe, expect, it } from 'vitest';
import { courseFor } from '../../src/core/course.js';
import { createState, step } from '../../src/core/engine.js';
import { tileKey } from '../../src/core/obstacles.js';
import { autopilot } from './autopilot.js';

// SS-9: whole Day 1 courses, with obstacles, targets, the bow, the quiver, pickups and horseshoes
// all in play at once. The seeds are fixed, so the results are too.

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
/** Ten minutes of ticks: far more than any Day 1 run needs. */
const CAP = 36_000;

/** @param {number} seed */
function playDay1(seed) {
  const course = courseFor(1, seed);
  let state = createState(seed, 1);
  /** @type {import('../../src/core/engine.js').Event[]} */
  const events = [];
  // Run until the end and until every arrow has landed and every target is settled.
  for (let i = 0; i < CAP; i += 1) {
    const out = step(state, autopilot(state, course), course);
    state = out.state;
    events.push(...out.events);
    if ((state.finished || (state.over && state.rider.crash === 0)) && state.arrows.length === 0) break;
  }
  return { course, state, events };
}

const runs = SEEDS.map((seed) => ({ seed, ...playDay1(seed) }));
const count = (type) => runs.reduce((n, r) => n + r.events.filter((e) => e.type === type).length, 0);

describe('Day 1 playthrough', () => {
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

  it('scores exactly the points of its hits', () => {
    for (const { state, events } of runs) {
      const points = events.filter((e) => e.type === 'targetHit').reduce((sum, e) => sum + e.points, 0);
      expect(state.score).toBe(points);
    }
  });

  it('takes 60-120 s at Trot with no crashes', () => {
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
