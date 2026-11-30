import { describe, expect, it } from 'vitest';
import { RULES } from '../../src/config/rules.js';
import { createState, fingerprint, rideFor, step } from '../../src/core/engine.js';
import { accuracy, addRideEvents, addRunTotals, createRideStats } from '../../src/core/stats.js';
import { hitPoints } from '../../src/core/targets.js';
import { autopilot } from '../../src/sim/autopilot.js';
import { SCRIPT_FINGERPRINT, SCRIPT_SEED, inputScript } from './script.js';

// Ride stats (SS-14) are counted from engine events only.

/** @returns {any} */
const landed = (tick = 0) => ({ type: 'arrowLanded', tick, side: 'left', x: 0, y: 0, offField: false });

/**
 * A targetHit event as the engine sends it, scored with the real hitPoints.
 * @param {{ring?: number, deadCenter?: boolean, pace?: any, crowd?: number}} [options]
 * @returns {any}
 */
function hit({ ring = 5, deadCenter = false, pace = 'trot', crowd = 1 } = {}) {
  const { base, points } = hitPoints(ring, deadCenter, pace, crowd);
  return {
    type: 'targetHit',
    tick: 0,
    kind: 'targetLarge',
    key: 1,
    ring,
    deadCenter,
    crowd,
    base,
    points,
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
  };
}

describe('ride stats', () => {
  it('start empty with a crowd peak of 1 and no accuracy', () => {
    const stats = createRideStats();
    expect(stats).toEqual({ landed: 0, hits: 0, bullseyes: 0, deadCenters: 0, crowdPeak: 1, paceBonus: 0 });
    expect(accuracy(stats)).toBeNull();
  });

  it('count landings, hits, bullseyes and dead centers', () => {
    const events = [];
    for (let i = 0; i < 10; i += 1) events.push(landed(i));
    events.push(hit({ ring: 10, deadCenter: true }), hit({ ring: 10 }));
    for (let i = 0; i < 5; i += 1) events.push(hit({ ring: 3 }));
    const stats = addRideEvents(createRideStats(), events);
    expect(stats).toMatchObject({ landed: 10, hits: 7, bullseyes: 2, deadCenters: 1 });
    expect(accuracy(stats)).toBe(70);
  });

  it('round accuracy down', () => {
    expect(accuracy({ landed: 3, hits: 2 })).toBe(66);
  });

  it('count the points the pace multiplier added', () => {
    const event = hit({ ring: 8, pace: 'gallop', crowd: 2 });
    expect(event.points).toBe(32);
    expect(addRideEvents(createRideStats(), [event]).paceBonus).toBe(16);
    expect(addRideEvents(createRideStats(), [hit({ ring: 8, crowd: 2 })]).paceBonus).toBe(0);
    // Canter rounds down before the crowd multiplier: floor(7 × 3 / 2) × 3 = 30, at Trot 21.
    expect(addRideEvents(createRideStats(), [hit({ ring: 7, pace: 'canter', crowd: 3 })]).paceBonus).toBe(9);
  });

  it("count a Royal Volley's three arrows as three", () => {
    const stats = addRideEvents(createRideStats(), [landed(), landed(), landed(), hit()]);
    expect(stats.landed).toBe(3);
    expect(accuracy(stats)).toBe(33);
  });

  it('keep the highest crowd multiplier', () => {
    /** @param {number} multiplier @returns {any} */
    const crowd = (multiplier) => ({ type: 'crowdChanged', tick: 0, from: 0, to: 0, multiplier, reason: 'hit' });
    expect(addRideEvents(createRideStats(), [crowd(2), crowd(4), crowd(1)]).crowdPeak).toBe(4);
  });

  it('add up over rides, keeping the highest peak', () => {
    const a = { landed: 4, hits: 3, bullseyes: 1, deadCenters: 0, crowdPeak: 3, paceBonus: 10 };
    const b = { landed: 6, hits: 2, bullseyes: 0, deadCenters: 1, crowdPeak: 2, paceBonus: 5 };
    expect(addRunTotals(a, b)).toEqual({
      landed: 10,
      hits: 5,
      bullseyes: 1,
      deadCenters: 1,
      crowdPeak: 3,
      paceBonus: 15,
    });
  });

  it('leave the scripted run and its fingerprint as they were, and count the same twice', () => {
    const count = () => {
      let state = createState(SCRIPT_SEED);
      let stats = createRideStats();
      for (const mask of inputScript()) {
        const out = step(state, mask);
        state = out.state;
        stats = addRideEvents(stats, out.events);
      }
      return { state, stats };
    };
    const first = count();
    expect(fingerprint(first.state)).toBe(SCRIPT_FINGERPRINT);
    expect(count().stats).toEqual(first.stats);
  });

  it("agree with a bot day's score and crowd", () => {
    let state = createState(7);
    const course = rideFor(state);
    let stats = createRideStats();
    let points = 0;
    let penalties = 0;
    while (!(state.finished || state.over) || state.arrows.length > 0) {
      const out = step(state, autopilot(state, course), course);
      state = out.state;
      stats = addRideEvents(stats, out.events);
      for (const e of out.events) {
        if (e.type === 'targetHit') points += e.points;
        if (e.type === 'penaltyHit') penalties += e.points;
      }
    }
    expect(stats.hits).toBeGreaterThan(0);
    expect(stats.hits).toBeGreaterThanOrEqual(state.targetsHit.length);
    expect(stats.landed).toBeGreaterThanOrEqual(stats.hits);
    expect(points - penalties).toBe(state.score);
    expect(stats.crowdPeak).toBe(state.crowd.peak);
    expect(stats.bullseyes).toBeLessThanOrEqual(stats.hits);
    expect(RULES.targets.rings).toBe(10);
  });
});
