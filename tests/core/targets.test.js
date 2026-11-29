import { describe, expect, it } from 'vitest';
import { RULES, SUB } from '../../src/config/rules.js';
import {
  hitPoints,
  missLine,
  ringFor,
  targetAt,
  targetCenter,
  targetSize,
  targetsPassed,
} from '../../src/core/targets.js';
import { INPUT, createState, step } from '../../src/core/engine.js';
import { tileKey } from '../../src/core/obstacles.js';
import { crowdLevel } from '../../src/core/crowd.js';
import { fixtureCourse, run } from './helpers.js';

/** @param {{crowd: {meter: number}}} state */
const crowdLevelOf = (state) => crowdLevel(state.crowd.meter);

// Target rules in isolation: geometry, rings, points, which target an arrow hits, and misses.

const PX = SUB;
const TILE = RULES.tile * SUB;

describe('rings', () => {
  it('scores the ring-boundary cases on a large target', () => {
    const cases = [
      [0, 10],
      [1 * PX, 10],
      [2 * PX, 9],
      [8 * PX, 6],
      [8 * PX + 1, 5],
      [15 * PX, 1],
      [16 * PX, 1],
      [16 * PX + 1, 0],
    ];
    for (const [d, ring] of cases) {
      expect(ringFor('targetLarge', d, 0).ring).toBe(ring);
      expect(ringFor('targetLarge', 0, -d).ring).toBe(ring);
    }
  });

  it('makes the small target smaller', () => {
    expect(ringFor('targetSmall', 13 * PX, 0).ring).toBe(0);
    expect(ringFor('targetLarge', 13 * PX, 0).ring).toBeGreaterThan(0);
    expect(ringFor('targetSmall', 12 * PX, 0).ring).toBe(1);
  });

  it('reaches every ring along both axes and a diagonal', () => {
    for (const kind of ['targetLarge', 'targetSmall']) {
      const r = targetSize(kind).radius * SUB;
      for (let ring = 1; ring <= 10; ring += 1) {
        // The middle of band k is (k - 0.5) × r / 10 from the center.
        const d = Math.floor(((21 - 2 * ring) * r) / 20);
        expect(ringFor(kind, d, 0).ring).toBe(ring);
        expect(ringFor(kind, 0, d).ring).toBe(ring);
        const diag = Math.floor((d * 707) / 1000);
        expect(ringFor(kind, -diag, diag).ring).toBe(ring);
      }
    }
  });

  it('marks dead center inside the core only', () => {
    const core = targetSize('targetLarge').deadCenter * SUB;
    expect(ringFor('targetLarge', 0, 0)).toEqual({ ring: 10, deadCenter: true });
    expect(ringFor('targetLarge', core, 0)).toEqual({ ring: 10, deadCenter: true });
    expect(ringFor('targetLarge', core + 1, 0)).toEqual({ ring: 10, deadCenter: false });
  });

  it('rejects other kinds', () => {
    expect(() => ringFor('barrel', 0, 0)).toThrow(/Not a target kind/);
  });
});

describe('points', () => {
  it('adds the dead-center bonus and multiplies by the pace at release, rounding down', () => {
    expect(hitPoints(8, false, 'trot')).toEqual({ base: 8, points: 8 });
    expect(hitPoints(8, false, 'gallop')).toEqual({ base: 8, points: 16 });
    expect(hitPoints(5, false, 'canter')).toEqual({ base: 5, points: 7 });
    const bonus = RULES.scoring.deadCenterBonus;
    expect(hitPoints(10, true, 'trot')).toEqual({ base: 10 + bonus, points: 10 + bonus });
    expect(hitPoints(10, true, 'gallop').points).toBe(2 * (10 + bonus));
  });

  it('multiplies the rings by the kind value, not the dead-center bonus (SS-11)', () => {
    const bonus = RULES.scoring.deadCenterBonus;
    const { value } = targetSize('pennant');
    expect(value).toBe(2);
    expect(targetSize('targetLarge').value).toBe(1);
    expect(targetSize('targetSmall').value).toBe(1);
    expect(hitPoints(7, false, 'trot', 1, targetSize('targetLarge').value)).toEqual({ base: 7, points: 7 });
    expect(hitPoints(10, false, 'trot', 1, value)).toEqual({ base: 20, points: 20 });
    expect(hitPoints(10, true, 'gallop', 1, value)).toEqual({ base: 20 + bonus, points: 2 * (20 + bonus) });
  });

  it('makes the pennant smaller than a small butt', () => {
    expect(ringFor('pennant', 9 * PX, 0).ring).toBe(0);
    expect(ringFor('pennant', 8 * PX, 0).ring).toBe(1);
    expect(targetSize('pennant').radius).toBeLessThan(targetSize('targetSmall').radius);
  });

  it('gives integers only', () => {
    for (let ring = 1; ring <= 10; ring += 1) {
      for (const pace of RULES.paces) {
        for (const dc of [false, true]) {
          const { base, points } = hitPoints(ring, dc, /** @type {any} */ (pace));
          expect(Number.isInteger(base) && Number.isInteger(points)).toBe(true);
        }
      }
    }
  });
});

describe('which target an arrow hits', () => {
  const course = fixtureCourse(['..T.......s', '.....a.....', '.T.t....TT.']);
  const [left, right] = course.objects.filter((o) => o.row === 10 && o.col >= 8);
  const leftTarget = course.objects.find((o) => o.row === 10 && o.col === 1);

  it('centers a target on its tile', () => {
    expect(targetCenter(leftTarget)).toEqual({ x: 48 * PX, y: 10 * TILE + 16 * PX });
  });

  it('finds the target landed on, with its offset', () => {
    const c = targetCenter(leftTarget);
    expect(targetAt(course.objects, c.x + 3 * PX, c.y - 2 * PX)).toEqual({
      target: leftTarget,
      ring: 8,
      deadCenter: false,
      dx: 3 * PX,
      dy: -2 * PX,
    });
  });

  it('misses beside a target and off the playfield', () => {
    const c = targetCenter(leftTarget);
    expect(targetAt(course.objects, c.x + 17 * PX, c.y)).toBeNull();
    expect(targetAt(course.objects, -5 * PX, c.y)).toBeNull();
    expect(targetAt(course.objects, RULES.columns * TILE + 5 * PX, c.y)).toBeNull();
  });

  it('ignores penalty objects and pickups', () => {
    const others = course.objects.filter((o) => o.category !== 'target');
    expect(others.length).toBe(2);
    for (const o of others) {
      expect(targetAt(course.objects, o.col * TILE + 16 * PX, o.row * TILE + 16 * PX)).toBeNull();
    }
  });

  it('picks the nearer center between adjacent targets, ties to course order', () => {
    const edge = 9 * TILE;
    const y = targetCenter(left).y;
    expect(targetAt(course.objects, edge, y)?.target).toBe(left); // on both edges: a tie
    expect(targetAt(course.objects, edge + 1, y)?.target).toBe(right);
    expect(targetAt(course.objects, edge - 1, y)?.target).toBe(left);
  });
});

describe('misses', () => {
  const course = fixtureCourse(['.T.........', '...........', '..........t']);
  const [near, far] = course.objects;

  it('reports a target once the rider passes its miss line', () => {
    const line = missLine(near);
    expect(line).toBe(targetCenter(near).y + RULES.targets.missRows * TILE);
    expect(targetsPassed(course.objects, line - 10, line)).toEqual([]);
    expect(targetsPassed(course.objects, line - 10, line + 1)).toEqual([near]);
    expect(targetsPassed(course.objects, line, line + 1)).toEqual([near]);
    expect(targetsPassed(course.objects, line + 1, line + 500)).toEqual([]);
    expect(targetsPassed(course.objects, 0, missLine(far) + 1)).toEqual([near, far]);
    expect(targetsPassed(course.objects, line + 1, line - 100)).toEqual([]);
  });

  it('is far enough that a missed target can never be hit after (config check)', () => {
    const { bow, crash, targets, paceSpeeds, tile } = RULES;
    const maxRadius = Math.max(...Object.values(targets.kinds).map((k) => k.radius));
    // A shot lands at most wobble.max behind where it was fired, so to hit a target it must be
    // fired no more than this far past the target's center (px).
    const reachBack = maxRadius + bow.wobble.max;
    // After a crash past the miss line, the rider restarts more than (missRows - respawnRows - 1)
    // rows past the center (respawn floors to a row).
    expect((targets.missRows - crash.respawnRows - 1) * tile).toBeGreaterThanOrEqual(reachBack);
    // An arrow fired within reachBack can still be flying while the rider travels on.
    const maxFlight = Math.ceil(((bow.maxRange + bow.wobble.max) * SUB) / bow.arrowSpeed);
    const travel = (Math.max(...paceSpeeds) * maxFlight) / SUB;
    expect(targets.missRows * tile).toBeGreaterThan(reachBack + travel);
  });
});

// ---- In the engine -------------------------------------------------------------------------

/** @typedef {import('../../src/core/courseCheck.js').Placed} Placed */
/** @typedef {import('../../src/core/engine.js').State} State */

/**
 * A course holding just these objects, sorted.
 * @param {...Placed} objects
 */
const courseOf = (...objects) => ({
  objects: objects.sort((a, b) => a.row - b.row || a.col - b.col),
});
/**
 * @param {string} kind
 * @param {number} col
 * @param {number} row
 * @returns {Placed}
 */
const target = (kind, col, row) => ({ kind, category: 'target', col, row, rows: 1 });

/**
 * A state with one more arrow, landing `flight` ticks from now `dx, dy` from `t`'s center.
 * @param {Placed} t
 * @param {number} dx
 * @param {number} dy
 * @param {{pace?: import('../../src/core/rider.js').Pace, crowd?: number, flight?: number, state?: State}} [options]
 * @returns {State}
 */
const arrowOn = (t, dx, dy, { pace = 'trot', crowd = 1, flight = 1, state = createState(1) } = {}) => {
  const c = targetCenter(t);
  const arrow = {
    side: /** @type {1} */ (1),
    fromX: 176 * PX,
    fromY: 0,
    toX: c.x + dx,
    toY: c.y + dy,
    age: 0,
    flight,
    pace,
    crowd,
  };
  return { ...state, arrows: [...state.arrows, arrow] };
};

/** @param {any[]} events @param {string} type */
const ofType = (events, type) => events.filter((e) => e.type === type);

describe('scoring in the engine', () => {
  const butt = target('targetLarge', 9, 20);
  const course = courseOf(butt);

  it('starts a run at zero with no targets hit or missed', () => {
    const state = createState(1);
    expect(state.score).toBe(0);
    expect(state.targetsHit).toEqual([]);
    expect(state.targetsMissed).toEqual([]);
  });

  it('scores a landing on a target, reporting the hit right after the landing', () => {
    const { state, events } = step(arrowOn(butt, 3 * PX, -2 * PX), 0, course);
    // Ring 8 is an inner ring (5 or better), so the crowd change follows the hit (SS-10).
    expect(events.map((e) => e.type)).toEqual(['arrowLanded', 'targetHit', 'crowdChanged']);
    const c = targetCenter(butt);
    expect(events[1]).toEqual({
      type: 'targetHit',
      tick: 0,
      kind: 'targetLarge',
      key: tileKey(butt),
      ring: 8,
      deadCenter: false,
      crowd: 1,
      base: 8,
      points: 8,
      x: c.x + 3 * PX,
      y: c.y - 2 * PX,
      dx: 3 * PX,
      dy: -2 * PX,
    });
    expect(state.score).toBe(8);
    expect(state.targetsHit).toEqual([tileKey(butt)]);
  });

  it('scores every arrow in the same target', () => {
    // Ring 7 at 6 px and ring 9 at 2 px.
    let state = arrowOn(butt, 6 * PX, 0, { flight: 1 });
    state = arrowOn(butt, 0, 2 * PX, { flight: 3, state });
    const { state: end, events } = run(state, 0, 4, course);
    const hits = ofType(events, 'targetHit');
    expect(hits.map((h) => [h.ring, h.dx, h.dy])).toEqual([
      [7, 6 * PX, 0],
      [9, 0, 2 * PX],
    ]);
    expect(end.score).toBe(16);
    expect(end.targetsHit).toEqual([tileKey(butt)]);
  });

  it('multiplies by the pace at release, not at landing', () => {
    expect(step(arrowOn(butt, 4 * PX, 0, { pace: 'gallop' }), 0, course).state.score).toBe(16);
    expect(step(arrowOn(butt, 9 * PX, 0, { pace: 'canter' }), 0, course).state.score).toBe(7);
    // Spur twice while a Trot arrow is in flight: still Trot points.
    let state = arrowOn(butt, 6 * PX, 0, { flight: 6 });
    state = step(state, INPUT.SPUR, course).state;
    state = step(state, 0, course).state;
    state = step(state, INPUT.SPUR, course).state;
    const { state: end, events } = run(state, 0, 3, course);
    expect(end.rider.pace).toBe('gallop');
    expect(ofType(events, 'targetHit')).toEqual([expect.objectContaining({ ring: 7, points: 7 })]);
  });

  it('multiplies by the crowd at release, after the pace rounding (SS-10)', () => {
    expect(hitPoints(5, false, 'canter', 3)).toEqual({ base: 5, points: 21 });
    expect(step(arrowOn(butt, 9 * PX, 0, { pace: 'canter', crowd: 3 }), 0, course).state.score).toBe(21);
    // Fired at x2; another arrow's inner hit raises the crowd to x3 before it lands in ring 9 at Trot.
    let state = { ...createState(1), crowd: { meter: 5, volley: false, peak: 2 } };
    state = arrowOn(butt, 0, 3 * PX, { crowd: 2, flight: 1, state });
    state = arrowOn(butt, 0, 2 * PX, { crowd: 2, flight: 3, state });
    const { state: end, events } = run(state, 0, 4, course);
    expect(ofType(events, 'targetHit').map((h) => [h.ring, h.crowd, h.points])).toEqual([
      [9, 2, 18],
      [9, 2, 18],
    ]);
    expect(end.crowd.meter).toBe(7);
    expect(crowdLevelOf(end)).toBe(3);
  });

  it('adds the dead-center bonus', () => {
    const { events } = step(arrowOn(butt, 0, 0), 0, course);
    expect(ofType(events, 'targetHit')).toEqual([
      expect.objectContaining({ ring: 10, deadCenter: true, points: 10 + RULES.scoring.deadCenterBonus }),
    ]);
  });

  it('scores nothing off target', () => {
    const { state, events } = step(arrowOn(butt, 17 * PX, 0), 0, course);
    expect(events.map((e) => e.type)).toEqual(['arrowLanded']);
    expect(state.score).toBe(0);
    expect(state.targetsHit).toEqual([]);
  });

  it('still scores arrows landing during a crash and after the run is over', () => {
    const crashing = createState(1);
    const inCrash = { ...crashing, rider: { ...crashing.rider, crash: 10 } };
    expect(step(arrowOn(butt, 0, 3 * PX, { state: inCrash }), 0, course).state.score).toBe(9);
    const over = { ...createState(1), over: true, horseshoes: 0 };
    expect(step(arrowOn(butt, 0, 3 * PX, { state: over }), 0, course).state.score).toBe(9);
  });

  it('scores a real shot fired from the trail', () => {
    // Fire right on open ground to learn where the arrow lands, then put a butt on that tile.
    const draw = 12;
    const inputs = [...Array(30).fill(0), ...Array(draw).fill(INPUT.DRAW_RIGHT), ...Array(60).fill(0)];
    let state = createState(1);
    let landed = null;
    for (const input of inputs) {
      const out = step(state, input, { objects: [] });
      state = out.state;
      landed ??= out.events.find((e) => e.type === 'arrowLanded') ?? null;
    }
    expect(landed).not.toBeNull();
    const placed = target('targetLarge', Math.floor(landed.x / TILE), Math.floor(landed.y / TILE));
    const c = targetCenter(placed);
    const expected = ringFor('targetLarge', landed.x - c.x, landed.y - c.y);
    state = createState(1);
    const events = [];
    for (const input of inputs) {
      const out = step(state, input, courseOf(placed));
      state = out.state;
      events.push(...out.events);
    }
    const hits = ofType(events, 'targetHit');
    expect(expected.ring).toBeGreaterThan(0);
    expect(hits).toEqual([expect.objectContaining({ ring: expected.ring, key: tileKey(placed) })]);
    expect(state.score).toBe(hits[0].points);
  });
});

describe('missed targets in the engine', () => {
  const near = target('targetLarge', 1, 2);

  it('reports an unhit target once, when the rider passes its miss line', () => {
    const line = missLine(near);
    let state = createState(1);
    const misses = [];
    for (let i = 0; i < 400; i += 1) {
      const before = state.world.distance;
      const out = step(state, 0, courseOf(near));
      state = out.state;
      for (const e of ofType(out.events, 'targetMissed')) misses.push({ e, before, after: state.world.distance });
    }
    expect(misses).toHaveLength(1);
    expect(misses[0].e).toEqual({
      type: 'targetMissed',
      tick: misses[0].e.tick,
      kind: 'targetLarge',
      key: tileKey(near),
    });
    expect(misses[0].before).toBeLessThanOrEqual(line);
    expect(misses[0].after).toBeGreaterThan(line);
    expect(state.targetsMissed).toEqual([tileKey(near)]);
  });

  it('never reports a hit target as missed', () => {
    const { state, events } = run(arrowOn(near, 0, 0), 0, 400, courseOf(near));
    expect(ofType(events, 'targetMissed')).toEqual([]);
    expect(state.targetsHit).toEqual([tileKey(near)]);
    expect(state.targetsMissed).toEqual([]);
  });

  it('reports a miss once, even after respawning behind the miss line', () => {
    // A barrel in the rider's lane just past the miss line: miss, crash, respawn behind, ride on.
    /** @type {Placed} */
    const barrel = { kind: 'barrel', category: 'obstacle', col: 5, row: 9, rows: 1 };
    const { state, events } = run(createState(1), 0, 600, courseOf(near, barrel));
    expect(ofType(events, 'respawned')).toHaveLength(1);
    expect(ofType(events, 'targetMissed')).toHaveLength(1);
    expect(state.targetsMissed).toEqual([tileKey(near)]);
  });

  it('checks no misses during a crash or once the run is over', () => {
    const base = createState(1);
    const atLine = { ...base, world: { distance: missLine(near) } };
    const crashing = { ...atLine, rider: { ...base.rider, crash: 30 } };
    expect(ofType(run(crashing, 0, 20, courseOf(near)).events, 'targetMissed')).toEqual([]);
    const over = { ...atLine, over: true, horseshoes: 0 };
    expect(ofType(run(over, 0, 20, courseOf(near)).events, 'targetMissed')).toEqual([]);
    // And riding on from the line reports it on the first tick.
    expect(ofType(step(atLine, 0, courseOf(near)).events, 'targetMissed')).toHaveLength(1);
  });
});
