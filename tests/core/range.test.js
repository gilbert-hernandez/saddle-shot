import { describe, expect, it } from 'vitest';
import { RULES, SUB } from '../../src/config/rules.js';
import { buildCourse, buildRange, courseGrid, rangeFor } from '../../src/core/course.js';
import { validateGrid } from '../../src/core/courseCheck.js';
import { INPUT, createState, fingerprint, rideFor, step } from '../../src/core/engine.js';
import { hashJson } from '../../src/core/hash.js';
import { targetCenter } from '../../src/core/targets.js';
import { RANGE } from '../../src/courses/index.js';
import { fixtureCourse, run } from './helpers.js';

// The Bonus Range (SS-13): building ranges and the engine's range rules.

const dayNumbers = [1, 2, 3, 4, 5, 6, 7];
const SEEDS = Array.from({ length: 200 }, (_, i) => Math.imul(i + 1, 2654435761) >>> 0);
const TILE = RULES.tile * SUB;

// Recorded with seed 12345, like the course fingerprints in course.test.js.
const RANGE_SEED = 12345;
const RANGE_FINGERPRINTS = [543064982, 2600151056, 99306175, 2923609664, 4095420851, 1172236776, 4135160441];

/**
 * Whole rows a rider covers in `ticks`, starting at Trot and easing to `pace` from the first tick.
 * @param {number} pace index into RULES.paceSpeeds
 * @param {number} ticks
 */
function reachRows(pace, ticks) {
  let speed = RULES.paceSpeeds[0];
  let distance = 0;
  for (let t = 0; t < ticks; t += 1) {
    speed = Math.min(RULES.paceSpeeds[pace], speed + RULES.paceEasing);
    distance += speed;
  }
  return Math.floor(distance / TILE);
}

/** @param {import('../../src/core/course.js').Course} course */
const targetsPer100Rows = (course) =>
  (course.objects.filter((o) => o.category === 'target').length * 100) / course.length;

describe('building ranges', () => {
  it('gives the same range for the same day and seed, frozen and cached by rangeFor', () => {
    expect(buildRange(2, 42)).toEqual(buildRange(2, 42));
    const range = rangeFor(2, 42);
    expect(rangeFor(2, 42)).toBe(range);
    expect(Object.isFrozen(range)).toBe(true);
    expect(range.range).toBe(true);
  });

  it('builds a different range on another day for some seed', () => {
    expect(SEEDS.some((seed) => hashJson(buildRange(1, seed)) !== hashJson(buildRange(2, seed)))).toBe(true);
  });

  it('keeps ranges and courses apart in the cache', () => {
    expect(rangeFor(3, 7)).not.toBe(buildCourse(3, 7));
    expect(rangeFor(3, 7).segments.every((s) => s.id.startsWith('range-'))).toBe(true);
  });

  it('rejects a day outside 1..7', () => {
    expect(() => buildRange(0, 1)).toThrow(/Day must be/);
    expect(() => buildRange(8, 1)).toThrow(/Day must be/);
  });

  it.each(dayNumbers)('Day %i range passes the segment checks and keeps to range kinds for 200 seeds', (day) => {
    for (const seed of SEEDS) {
      const range = buildRange(day, seed);
      expect(validateGrid(courseGrid(range)), `seed ${seed}`).toEqual([]);
      expect(range.objects.filter((o) => !RANGE.kinds.includes(o.kind))).toEqual([]);
    }
  });

  it.each(dayNumbers)('Day %i range has more targets per 100 rows than any course of its seed', (day) => {
    for (const seed of SEEDS) {
      const densest = Math.max(...dayNumbers.map((d) => targetsPer100Rows(buildCourse(d, seed))));
      expect(targetsPer100Rows(buildRange(day, seed)), `seed ${seed}`).toBeGreaterThan(densest);
    }
  });

  it('is too long for a Trot and short enough for a Canter in the time limit', () => {
    const trot = reachRows(0, RULES.range.timeTicks);
    // 4 rows to spare for a late spur and a few lane changes.
    const canter = reachRows(1, RULES.range.timeTicks) - 4;
    const lengths = dayNumbers.flatMap((day) => SEEDS.map((seed) => buildRange(day, seed).length));
    expect(Math.min(...lengths)).toBeGreaterThan(trot);
    expect(Math.max(...lengths)).toBeLessThan(canter);
  });

  it('leaves the courses as they were', () => {
    const before = dayNumbers.map((day) => hashJson(buildCourse(day, RANGE_SEED)));
    for (const day of dayNumbers) buildRange(day, RANGE_SEED);
    expect(dayNumbers.map((day) => hashJson(buildCourse(day, RANGE_SEED)))).toEqual(before);
  });

  it('matches the recorded fingerprint for each day', () => {
    expect(dayNumbers.map((day) => hashJson(buildRange(day, RANGE_SEED)))).toEqual(RANGE_FINGERPRINTS);
  });
});

/** @param {any[]} events @param {string} type */
const ofType = (events, type) => events.filter((e) => e.type === type);

/**
 * `state` with an arrow landing `flight` ticks from now at `t`'s center offset by dx, fired at `pace`
 * with crowd multiplier `crowd`.
 */
function withArrow(state, t, { dx = 0, flight = 1, pace = 'trot', crowd = 1 } = {}) {
  const c = targetCenter(t);
  const arrow = { side: 1, fromX: 176 * SUB, fromY: 0, toX: c.x + dx, toY: c.y, age: 0, flight, pace, crowd };
  return { ...state, arrows: [...state.arrows, arrow] };
}

describe('range runs', () => {
  it('records that a state is a range; course states have no range field', () => {
    const range = createState(42, 3, { horseshoes: 2, range: true });
    expect(range).toMatchObject({ range: true, seed: 42, day: 3, horseshoes: 2, tick: 0, score: 0 });
    expect(range.quiver).toBe(RULES.quiver.start);
    expect('range' in createState(42, 3)).toBe(false);
    expect(range.rng).not.toBe(createState(42, 3).rng);
    expect(rideFor(range)).toBe(rangeFor(3, 42));
  });

  it('ends on a crash with no horseshoe lost, and never respawns', () => {
    const course = fixtureCourse(['....hhh....']);
    const start = createState(1, 1, { horseshoes: 1, range: true });
    const { state, events } = run(start, 0, 400, course);
    expect(ofType(events, 'crashed')).toEqual([expect.objectContaining({ horseshoes: 1 })]);
    expect(ofType(events, 'outOfHorseshoes')).toEqual([]);
    expect(ofType(events, 'respawned')).toEqual([]);
    expect(state).toMatchObject({ horseshoes: 1, over: true, finished: false });
    expect(state.rider.crash).toBe(0);
    const later = run(state, INPUT.SPUR | INPUT.STEER_LEFT, 600, course).state;
    expect(later.world.distance).toBe(state.world.distance);
    expect(later.rider.x).toBe(state.rider.x);
  });

  it('runs out of time at Trot before the finish line, once', () => {
    const course = { objects: [], length: 60 };
    const { state, events } = run(createState(1, 1, { range: true }), 0, RULES.range.timeTicks + 300, course);
    expect(ofType(events, 'timeUp')).toEqual([{ type: 'timeUp', tick: RULES.range.timeTicks }]);
    expect(ofType(events, 'finished')).toEqual([]);
    expect(state).toMatchObject({ over: true, timeUp: true, finished: false });
  });

  it('reaches the finish line in time at Canter, even on the longest range', () => {
    const course = { objects: [], length: 71 };
    const first = step(createState(1, 1, { range: true }), INPUT.SPUR, course);
    const { state, events } = run(first.state, 0, RULES.range.timeTicks, course);
    expect(ofType(events, 'finished')).toHaveLength(1);
    expect(ofType(events, 'timeUp')).toEqual([]);
    expect(state.finished).toBe(true);
    expect('timeUp' in state).toBe(false);
  });

  it('never runs a clock on a course', () => {
    const { events } = run(createState(1), 0, RULES.range.timeTicks + 10);
    expect(ofType(events, 'timeUp')).toEqual([]);
  });

  it('lets an arrow in flight when time runs out land and score', () => {
    const butt = { kind: 'targetLarge', category: 'target', col: 9, row: 60, rows: 1 };
    const course = { objects: [butt] };
    const late = withArrow({ ...createState(1, 1, { range: true }), tick: RULES.range.timeTicks }, butt, {
      flight: 3,
    });
    const { state, events } = run(late, 0, 5, course);
    expect(ofType(events, 'timeUp')).toHaveLength(1);
    expect(ofType(events, 'targetHit')).toHaveLength(1);
    expect(state.score).toBeGreaterThan(0);
    expect(state.targetsHit).toHaveLength(1);
  });

  it('scores a shot exactly as a course does', () => {
    const butt = { kind: 'targetLarge', category: 'target', col: 9, row: 30, rows: 1 };
    const course = { objects: [butt] };
    const shot = { dx: 7 * SUB, pace: 'canter', crowd: 2 };
    const onCourse = run(withArrow(createState(5), butt, shot), 0, 2, course);
    const inRange = run(withArrow(createState(5, 1, { range: true }), butt, shot), 0, 2, course);
    const hit = ofType(onCourse.events, 'targetHit')[0];
    expect(hit.points).toBeGreaterThan(0);
    expect(ofType(inRange.events, 'targetHit')[0]).toEqual(hit);
    expect(inRange.state.score).toBe(onCourse.state.score);
  });

  it('counts every target not hit as missed once the range is over', () => {
    // Riding straight up with no input ends on a hay bale or on the clock; either way it settles.
    let state = createState(9, 4, { range: true });
    for (let i = 0; i < RULES.range.timeTicks + 60; i += 1) state = step(state, 0).state;
    const targets = rideFor(state).objects.filter((o) => o.category === 'target').length;
    expect(state.over).toBe(true);
    expect(state.targetsHit.length + state.targetsMissed.length).toBe(targets);
  });

  it('gives the same run for the same range and inputs', () => {
    const ride = () => {
      let state = createState(77, 2, { range: true });
      for (let i = 0; i < RULES.range.timeTicks + 60; i += 1) {
        const input =
          (i === 0 ? INPUT.SPUR : 0) | (i % 90 < 30 ? INPUT.DRAW_LEFT : 0) | (i % 47 === 0 ? INPUT.JUMP : 0);
        state = step(state, input).state;
      }
      return state;
    };
    const a = ride();
    expect(fingerprint(ride())).toBe(fingerprint(a));
    expect(a.over || a.finished).toBe(true);
  });
});
