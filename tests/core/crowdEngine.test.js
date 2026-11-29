import { describe, expect, it } from 'vitest';
import { RULES, SUB } from '../../src/config/rules.js';
import { aimFor } from '../../src/core/bow.js';
import { crowdLevel } from '../../src/core/crowd.js';
import { INPUT, createState, fingerprint, step } from '../../src/core/engine.js';
import { tileKey } from '../../src/core/obstacles.js';
import { hitPoints, targetCenter } from '../../src/core/targets.js';
import { fixtureCourse, run } from './helpers.js';

// SS-10: the crowd inside the engine — build-up, drops, penalty objects, the multiplier at release
// and the Royal Volley. Arrows are put straight into the state where only the landing matters.

const PX = SUB;
const TILE = RULES.tile * SUB;
const { full, drops, volley } = RULES.crowd;

/** @typedef {import('../../src/core/engine.js').State} State */
/** @typedef {import('../../src/core/courseCheck.js').Placed} Placed */

/**
 * @param {string} kind
 * @param {import('../../src/courses/legend.js').Category} category
 * @param {number} col
 * @param {number} row
 * @returns {Placed}
 */
const placed = (kind, category, col, row) => ({ kind, category, col, row, rows: 1 });

/** @param {State} state @param {number} meter @param {boolean} [ready] @returns {State} */
const withMeter = (state, meter, ready = false) => ({
  ...state,
  crowd: { meter, volley: ready, peak: crowdLevel(meter) },
});

/**
 * Add an arrow landing (dx, dy) from an object's tile center after `flight` ticks.
 * @param {State} state
 * @param {Placed} object
 * @param {number} dx
 * @param {number} dy
 * @param {{flight?: number, crowd?: number}} [options]
 */
const arrowAt = (state, object, dx, dy, { flight = 1, crowd = 1 } = {}) => {
  const c = targetCenter(object);
  const arrow = {
    side: 1,
    fromX: 176 * PX,
    fromY: 0,
    toX: c.x + dx,
    toY: c.y + dy,
    age: 0,
    flight,
    pace: 'trot',
    crowd,
  };
  return { ...state, arrows: [...state.arrows, /** @type {any} */ (arrow)] };
};

/**
 * Ride with `inputAt(tick)` until `until(state, events)` or `max` ticks.
 * @param {State} state
 * @param {any} course
 * @param {(state: State, events: any[]) => boolean} until
 * @param {{inputAt?: (tick: number) => number, max?: number}} [options]
 */
function rideUntil(state, course, until, { inputAt = () => 0, max = 2000 } = {}) {
  const events = [];
  for (let i = 0; i < max; i += 1) {
    const out = step(state, inputAt(state.tick), course);
    state = out.state;
    events.push(...out.events);
    if (until(state, out.events)) break;
  }
  return { state, events };
}

/** @param {any[]} events @param {string} type */
const ofType = (events, type) => events.filter((e) => e.type === type);
const types = (events) => events.map((e) => e.type);

/** Ring offsets on a large target: ring 10 at 0 px, 9 at 2 px, 8 at 4 px, 7 at 6 px. */
const RING = { 10: 0, 9: 2 * PX, 8: 4 * PX, 7: 6 * PX, 4: 12 * PX };

describe('crowd in the engine', () => {
  const butt = placed('targetLarge', 'target', 9, 20);
  const course = { objects: [butt] };

  it('starts every run with an empty meter', () => {
    expect(createState(1).crowd).toEqual({ meter: 0, volley: false, peak: 1 });
  });

  it('builds over consecutive inner-ring hits, in landing order', () => {
    let state = createState(1);
    state = arrowAt(state, butt, 0, RING[10], { flight: 1 });
    state = arrowAt(state, butt, 0, RING[8], { flight: 1 });
    state = arrowAt(state, butt, RING[9], 0, { flight: 2 });
    const { state: end, events } = run(state, 0, 3, course);
    expect(end.crowd.meter).toBe(3);
    expect(ofType(events, 'crowdChanged').map((e) => [e.from, e.to, e.reason])).toEqual([
      [0, 1, 'hit'],
      [1, 2, 'hit'],
      [2, 3, 'hit'],
    ]);
    expect(ofType(events, 'crowdChanged').at(-1).multiplier).toBe(2);
    expect(end.crowd.peak).toBe(2);
  });

  it('leaves the meter on an outer-ring hit', () => {
    const state = arrowAt(withMeter(createState(1), 4), butt, RING[4], 0);
    const { state: end, events } = step(state, 0, course);
    expect(types(events)).toEqual(['arrowLanded', 'targetHit']);
    expect(end.crowd.meter).toBe(4);
  });

  it('drops on a missed target', () => {
    const missCourse = fixtureCourse(['.T.........']);
    const { state, events } = rideUntil(withMeter(createState(1), 7), missCourse, (_s, ev) =>
      ev.some((e) => e.type === 'targetMissed'),
    );
    const at = types(events).indexOf('targetMissed');
    expect(events[at + 1]).toMatchObject({ type: 'crowdChanged', from: 7, to: 7 - drops.miss, reason: 'miss' });
    expect(state.crowd.meter).toBe(7 - drops.miss);
  });

  it('drops on a crash, on the crash tick, never below 0', () => {
    const barrel = fixtureCourse(['.....b.....']);
    const crashed = (_s, ev) => ev.some((e) => e.type === 'crashed');
    const hit = rideUntil(withMeter(createState(1), 7), barrel, crashed);
    const at = types(hit.events).indexOf('crashed');
    expect(hit.events[at + 1]).toMatchObject({ type: 'crowdChanged', to: 7 - drops.crash, reason: 'crash' });
    expect(hit.events[at + 1].tick).toBe(hit.events[at].tick);
    expect(hit.state.crowd.meter).toBe(7 - drops.crash);
    expect(rideUntil(withMeter(createState(1), 1), barrel, crashed).state.crowd.meter).toBe(0);
  });

  it('drops for targets missed at the end of a finished course', () => {
    const short = { length: 12, objects: [placed('targetLarge', 'target', 1, 11)] };
    const { state, events } = rideUntil(withMeter(createState(1), 5), short, (s) => s.finished);
    expect(ofType(events, 'targetMissed')).toHaveLength(1);
    expect(state.crowd.meter).toBe(5 - drops.miss);
  });
});

describe('penalty objects in the engine', () => {
  it.each(['spectator', 'herald', 'banner'])('costs points and crowd for a %s', (kind) => {
    const object = placed(kind, 'penalty', 1, 20);
    const { points, drop } = RULES.crowd.penalties[kind];
    const state = arrowAt(withMeter({ ...createState(1), score: 100 }, full, true), object, 2 * PX, 0);
    const { state: end, events } = step(state, 0, { objects: [object] });
    expect(types(events)).toEqual(['arrowLanded', 'penaltyHit', 'crowdChanged']);
    const c = targetCenter(object);
    expect(events[1]).toEqual({
      type: 'penaltyHit',
      tick: 0,
      kind,
      key: tileKey(object),
      points,
      x: c.x + 2 * PX,
      y: c.y,
    });
    expect(events[2]).toMatchObject({ reason: 'penalty', from: full, to: Math.max(0, full - drop) });
    expect(end.score).toBe(100 - points);
    // A drop doesn't take a ready volley away.
    expect(end.crowd.volley).toBe(true);
  });

  it('never takes the score below 0 and reports what it took', () => {
    const banner = placed('banner', 'penalty', 1, 20);
    const state = arrowAt({ ...createState(1), score: 5 }, banner, 0, 0);
    const { state: end, events } = step(state, 0, { objects: [banner] });
    expect(ofType(events, 'penaltyHit')[0].points).toBe(5);
    expect(end.score).toBe(0);
    const again = step(arrowAt(end, banner, 0, 0), 0, { objects: [banner] });
    expect(ofType(again.events, 'penaltyHit')[0].points).toBe(0);
    expect(again.state.score).toBe(0);
  });

  it('lets a target win over a penalty object under the same spot', () => {
    // Default circles never overlap a neighbouring target's, so widen the spectator's for this test.
    const saved = RULES.crowd.penalties.spectator.radius;
    RULES.crowd.penalties.spectator.radius = 30;
    try {
      const butt = placed('targetLarge', 'target', 1, 20);
      const spectator = placed('spectator', 'penalty', 2, 20);
      const objects = [butt, spectator];
      const state = arrowAt(createState(1), butt, 12 * PX, 0);
      const { events } = step(state, 0, { objects });
      expect(types(events)).toEqual(['arrowLanded', 'targetHit']);
      const outside = step(arrowAt(createState(1), butt, 20 * PX, 0), 0, { objects });
      expect(types(outside.events)).toEqual(['arrowLanded', 'penaltyHit']);
    } finally {
      RULES.crowd.penalties.spectator.radius = saved;
    }
  });
});

describe('royal volley in the engine', () => {
  const butt = placed('targetLarge', 'target', 9, 20);

  it('is called when a hit fills the meter, after the hit and its crowd change', () => {
    const state = arrowAt(withMeter(createState(1), full - 1), butt, 0, RING[9]);
    const { state: end, events } = step(state, 0, { objects: [butt] });
    expect(types(events)).toEqual(['arrowLanded', 'targetHit', 'crowdChanged', 'volleyReady']);
    expect(end.crowd).toEqual({ meter: full, volley: true, peak: 5 });
  });

  /** Hold Draw Right for `draw` ticks from `from`, then let go. */
  const drawRight = (from, draw) => (tick) => (tick >= from && tick < from + draw ? INPUT.DRAW_RIGHT : 0);
  const fired = (_s, ev) => ev.some((e) => e.type === 'fired');

  it('fires three arrows for one, spread along the course, and spends the volley', () => {
    const start = withMeter({ ...createState(1), quiver: 5 }, full, true);
    const open = { objects: [] };
    const { state, events } = rideUntil(start, open, fired, { inputAt: drawRight(0, 30) });
    const shot = ofType(events, 'fired')[0];
    expect(shot.volley).toBe(true);
    expect(state.quiver).toBe(4);
    expect(state.arrows).toHaveLength(3);
    expect(state.crowd).toMatchObject({ meter: volley.meterAfter, volley: false });
    const at = types(events).indexOf('fired');
    expect(events[at + 1]).toMatchObject({ type: 'crowdChanged', reason: 'volley', from: full, to: volley.meterAfter });

    // A clean release: the middle arrow lands where aimFor says (from the rider's position on the
    // release tick, as the bow sees it), the others spreadPx either side.
    const aim = aimFor({ side: 1, x: state.rider.x, y: state.world.distance, speed: state.rider.speed, draw: 30 });
    const spread = volley.spreadPx * SUB;
    expect(state.arrows.map((a) => a.toY)).toEqual([aim.y - spread, aim.y, aim.y + spread]);
    expect(state.arrows.map((a) => a.toX)).toEqual([aim.x, aim.x, aim.x]);
    expect(state.arrows.every((a) => a.crowd === 5 && a.flight === aim.flight)).toBe(true);

    // The volley's arrows score at x5 even though the meter has dropped to x3.
    const middle = state.arrows[1];
    const target = placed('targetLarge', 'target', Math.floor(middle.toX / TILE), Math.floor(middle.toY / TILE));
    const landed = rideUntil(state, { objects: [target] }, (s) => s.arrows.length === 0).events;
    const hits = ofType(landed, 'targetHit');
    expect(hits.length).toBeGreaterThan(0);
    for (const hit of hits) {
      expect(hit.crowd).toBe(5);
      expect(hit.points).toBe(hitPoints(hit.ring, hit.deadCenter, 'trot', 5).points);
    }
  });

  it('fires a single arrow with volley false when none is ready', () => {
    const { state, events } = rideUntil(createState(1), { objects: [] }, fired, { inputAt: drawRight(0, 30) });
    expect(ofType(events, 'fired')[0].volley).toBe(false);
    expect(state.arrows).toHaveLength(1);
    expect(state.arrows[0].crowd).toBe(1);
  });

  it('keeps a ready volley through a cancelled draw and a crash', () => {
    const barrel = fixtureCourse(['.....b.....']);
    let state = withMeter(createState(1), full, true);
    // Too short a draw cancels and keeps the volley.
    state = rideUntil(state, barrel, () => false, { inputAt: drawRight(0, 3), max: 5 }).state;
    expect(state.crowd.volley).toBe(true);
    expect(state.arrows).toEqual([]);
    // Crash into the barrel: the meter drops, the volley stays.
    state = rideUntil(state, barrel, (_s, ev) => ev.some((e) => e.type === 'crashed')).state;
    expect(state.crowd.meter).toBe(full - drops.crash);
    expect(state.crowd.volley).toBe(true);
    // After the respawn, the next release fires the volley.
    state = rideUntil(state, barrel, (_s, ev) => ev.some((e) => e.type === 'respawned')).state;
    const from = state.tick + 1;
    const out = rideUntil(state, barrel, fired, { inputAt: drawRight(from, 30) });
    expect(ofType(out.events, 'fired')[0].volley).toBe(true);
    expect(out.state.arrows).toHaveLength(3);
    expect(out.state.crowd.volley).toBe(false);
  });

  it('replays the same crowd run to the same state', () => {
    const spectator = placed('spectator', 'penalty', 1, 14);
    const objects = [spectator, butt]; // sorted by row
    const once = () => {
      let state = withMeter(createState(77), full - 1);
      state = arrowAt(state, butt, 0, RING[10], { flight: 2 });
      state = arrowAt(state, spectator, 0, 0, { flight: 4 });
      return rideUntil(state, { objects }, (s) => s.tick > 120, { inputAt: drawRight(10, 30) });
    };
    const a = once();
    const b = once();
    expect(types(a.events)).toContain('volleyReady');
    expect(types(a.events)).toContain('penaltyHit');
    expect(ofType(a.events, 'fired')[0].volley).toBe(true);
    expect(b.state.crowd).toEqual(a.state.crowd);
    expect(b.state.score).toBe(a.state.score);
    expect(b.events).toEqual(a.events);
    expect(fingerprint(b.state)).toBe(fingerprint(a.state));
  });
});
