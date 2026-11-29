import { describe, expect, it } from 'vitest';
import { RULES, SUB } from '../../src/config/rules.js';
import { finishLine } from '../../src/core/course.js';
import { INPUT, createState, fingerprint, step } from '../../src/core/engine.js';
import { tileKey } from '../../src/core/obstacles.js';
import { fixtureCourse } from './helpers.js';

// SS-9: a course ends at its finish line. These tests use short courses with a length.

const TILE = RULES.tile * SUB;
const ALL_BITS = Object.values(INPUT).reduce((a, b) => a | b, 0);

/** @typedef {import('../../src/core/engine.js').State} State */
/** @typedef {import('../../src/core/engine.js').Event} Event */

/** An open course `length` rows long, plus any objects. */
const openCourse = (length, objects = []) => ({ length, objects });

/**
 * @param {string} kind
 * @param {number} col
 * @param {number} row
 * @returns {import('../../src/core/courseCheck.js').Placed}
 */
const target = (kind, col, row) => ({ kind, category: 'target', col, row, rows: 1 });

/**
 * Step until `done(state, events)` or `cap` ticks, with `inputAt(tick)` as input.
 * @param {State} state
 * @param {any} course
 * @param {(tick: number) => number} inputAt
 * @param {(state: State, events: Event[]) => boolean} done
 */
function rideUntil(state, course, inputAt, done, cap = 20_000) {
  /** @type {{tick: number, events: Event[], state: State}[]} */
  const log = [];
  for (let i = 0; i < cap; i += 1) {
    const out = step(state, inputAt(state.tick), course);
    state = out.state;
    log.push({ tick: state.tick - 1, events: out.events, state });
    if (done(state, out.events)) break;
  }
  return { state, log, events: log.flatMap((l) => l.events) };
}

const ofType = (events, type) => events.filter((e) => e.type === type);

describe('course finish', () => {
  it('puts the finish line at the end of the last row, and none on a course without a length', () => {
    expect(finishLine({ length: 20 })).toBe(20 * TILE);
    expect(finishLine({})).toBe(Infinity);
  });

  it('starts unfinished', () => {
    expect(createState(1).finished).toBe(false);
  });

  it('finishes once, on the tick the distance reaches the line', () => {
    const course = openCourse(20);
    const { state, log, events } = rideUntil(
      createState(1),
      course,
      () => 0,
      (s) => s.finished,
    );
    const finishTick = log.at(-1);
    expect(finishTick.events.map((e) => e.type)).toEqual(['finished']);
    expect(state.world.distance).toBeGreaterThanOrEqual(20 * TILE);
    expect(log.at(-2).state.world.distance).toBeLessThan(20 * TILE);
    expect(ofType(events, 'finished')).toHaveLength(1);

    const after = rideUntil(
      state,
      course,
      () => 0,
      () => false,
      600,
    );
    expect(ofType(after.events, 'finished')).toEqual([]);
    expect(after.state.finished).toBe(true);
  });

  it('freezes the run after the finish, whatever the input', () => {
    const course = openCourse(20);
    const { state } = rideUntil(
      createState(3),
      course,
      () => 0,
      (s) => s.finished,
    );
    const masks = [
      ALL_BITS,
      INPUT.SPUR,
      INPUT.JUMP,
      INPUT.STEER_LEFT,
      INPUT.DRAW_LEFT,
      0,
      INPUT.DRAW_RIGHT,
      INPUT.REIN,
    ];
    let s = state;
    const events = [];
    for (let i = 0; i < 600; i += 1) {
      const out = step(s, masks[i % masks.length], course);
      s = out.state;
      events.push(...out.events);
    }
    expect(events).toEqual([]);
    expect(s.world).toEqual(state.world);
    expect(s.rider).toEqual(state.rider);
    expect(s.bow.side).toBe(0);
    expect([s.horseshoes, s.quiver, s.picked, s.score]).toEqual([
      state.horseshoes,
      state.quiver,
      state.picked,
      state.score,
    ]);
  });

  it('puts a draw in progress away at the line without using an arrow', () => {
    const course = openCourse(20);
    // Start drawing 20 ticks before the line and keep holding.
    const { log: probe } = rideUntil(
      createState(1),
      course,
      () => 0,
      (s) => s.finished,
    );
    const finishTick = probe.at(-1).tick;
    const { state, log } = rideUntil(
      createState(1),
      course,
      (t) => (t >= finishTick - 20 ? INPUT.DRAW_RIGHT : 0),
      (s) => s.finished,
    );
    expect(log.at(-1).events.map((e) => e.type)).toEqual(['drawCancelled', 'finished']);
    expect(state.quiver).toBe(RULES.quiver.start);
    const released = step(state, 0, course);
    expect(released.events).toEqual([]);
    expect(released.state.quiver).toBe(RULES.quiver.start);
  });

  it('lands the rider on the line if it was in the air', () => {
    const course = openCourse(20);
    const { log: probe } = rideUntil(
      createState(1),
      course,
      () => 0,
      (s) => s.finished,
    );
    const finishTick = probe.at(-1).tick;
    const { state, events } = rideUntil(
      createState(1),
      course,
      (t) => (t === finishTick - 3 ? INPUT.JUMP | INPUT.STEER_RIGHT : t > finishTick - 3 ? INPUT.STEER_RIGHT : 0),
      (s) => s.finished,
    );
    expect(ofType(events, 'jumped')).toHaveLength(1);
    expect(state.rider).toMatchObject({ air: 0, height: 0, vx: 0 });
  });

  it('starts no draw and reports no dry draw after the finish', () => {
    const course = openCourse(20);
    const { state } = rideUntil(
      createState(1),
      course,
      () => 0,
      (s) => s.finished,
    );
    for (const s of [state, { ...state, quiver: 0 }]) {
      let cur = step(s, 0, course).state;
      const out = step(cur, INPUT.DRAW_LEFT, course);
      cur = out.state;
      expect(out.events).toEqual([]);
      expect(cur.bow.side).toBe(0);
    }
  });

  it('lands and scores an arrow fired just before the line, after it', () => {
    const draw = RULES.bow.fullDrawTicks;
    const fireAt = 60;
    const inputAt = (t) => (t >= fireAt - draw && t < fireAt ? INPUT.DRAW_RIGHT : 0);
    // Learn where the shot lands on open ground.
    const probe = rideUntil(createState(1), { objects: [] }, inputAt, (_s, ev) =>
      ev.some((e) => e.type === 'arrowLanded'),
    );
    const fired = probe.events.find((e) => e.type === 'fired');
    const landed = probe.events.find((e) => e.type === 'arrowLanded');
    expect(fired && landed).toBeTruthy();
    // A finish line a few ticks after the shot, before it lands.
    const atFire = probe.log.find((l) => l.tick === fired.tick).state.world.distance;
    const length = Math.floor(atFire / TILE) + 1;
    const butt = target('targetLarge', Math.floor(landed.x / TILE), Math.floor(landed.y / TILE));
    const course = openCourse(length, [butt]);
    const { events } = rideUntil(createState(1), course, inputAt, (s) => s.finished && s.arrows.length === 0);
    const types = events.map((e) => e.type);
    expect(types.indexOf('finished')).toBeGreaterThan(-1);
    expect(types.indexOf('targetHit')).toBeGreaterThan(types.indexOf('finished'));
    expect(types).not.toContain('targetMissed');
  });

  it('never has a run both over and finished', () => {
    // A hay bale in the rider's column right before the line, with one horseshoe left.
    const fixture = fixtureCourse(['.....h.....'], { offset: 10 });
    const course = { ...fixture, length: 12 };
    const start = { ...createState(1), horseshoes: 1 };
    const { state } = rideUntil(
      start,
      course,
      () => 0,
      () => false,
      2000,
    );
    expect(state.over).toBe(true);
    expect(state.finished).toBe(false);

    const clear = rideUntil(
      createState(1),
      openCourse(12),
      () => 0,
      (s) => s.finished,
    );
    expect(clear.state.over).toBe(false);
  });

  it('gives the same finish for the same seed and inputs', () => {
    const course = openCourse(60, [target('targetLarge', 9, 30), target('targetSmall', 1, 45)]);
    const inputAt = (t) => [0, INPUT.SPUR, INPUT.DRAW_RIGHT, INPUT.DRAW_RIGHT, 0, INPUT.STEER_LEFT][(t >> 4) % 6];
    const a = rideUntil(createState(77), course, inputAt, (s) => s.finished && s.arrows.length === 0);
    const b = rideUntil(createState(77), course, inputAt, (s) => s.finished && s.arrows.length === 0);
    expect(a.log.find((l) => l.state.finished).tick).toBe(b.log.find((l) => l.state.finished).tick);
    expect(a.state.score).toBe(b.state.score);
    expect(fingerprint(a.state)).toBe(fingerprint(b.state));
  });
});

describe('targets left at the finish', () => {
  it('reports every unresolved target missed once on the finish tick when nothing is in flight', () => {
    const near = [target('targetLarge', 9, 17), target('targetSmall', 1, 18), target('targetLarge', 1, 19)];
    const course = openCourse(20, near);
    const { state, log } = rideUntil(
      createState(1),
      course,
      () => 0,
      (s) => s.finished,
    );
    const last = log.at(-1);
    expect(last.events.map((e) => e.type)).toEqual(['finished', 'targetMissed', 'targetMissed', 'targetMissed']);
    expect(ofType(last.events, 'targetMissed').map((e) => e.key)).toEqual(near.map(tileKey));
    expect(state.targetsMissed).toEqual(near.map(tileKey).sort((a, b) => a - b));
    expect(step(state, 0, course).events).toEqual([]);
  });

  it('waits for an arrow in flight, which hits, and misses the rest when it lands', () => {
    const draw = RULES.bow.fullDrawTicks;
    const fireAt = 60;
    const inputAt = (t) => (t >= fireAt - draw && t < fireAt ? INPUT.DRAW_RIGHT : 0);
    const probe = rideUntil(createState(1), { objects: [] }, inputAt, (_s, ev) =>
      ev.some((e) => e.type === 'arrowLanded'),
    );
    const fired = probe.events.find((e) => e.type === 'fired');
    const landed = probe.events.find((e) => e.type === 'arrowLanded');
    const atFire = probe.log.find((l) => l.tick === fired.tick).state.world.distance;
    const length = Math.floor(atFire / TILE) + 1;
    const butt = target('targetLarge', Math.floor(landed.x / TILE), Math.floor(landed.y / TILE));
    const other = target('targetSmall', 1, length - 1);
    const course = openCourse(
      length,
      [butt, other].sort((a, b) => a.row - b.row || a.col - b.col),
    );
    const { state, log } = rideUntil(createState(1), course, inputAt, (s) => s.finished && s.arrows.length === 0);
    const finishAt = log.findIndex((l) => l.state.finished);
    const landingAt = log.findIndex((l) => l.events.some((e) => e.type === 'targetHit'));
    expect(landingAt).toBeGreaterThan(finishAt);
    const misses = log.flatMap((l) => ofType(l.events, 'targetMissed').map((e) => ({ tick: l.tick, key: e.key })));
    expect(misses).toEqual([{ tick: log[landingAt].tick, key: tileKey(other) }]);
    expect(state.targetsHit).toEqual([tileKey(butt)]);
    expect(step(state, 0, course).events).toEqual([]);
  });
});
