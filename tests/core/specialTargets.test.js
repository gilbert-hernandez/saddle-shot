import { describe, expect, it } from 'vitest';
import { RULES, SUB } from '../../src/config/rules.js';
import { createState, step } from '../../src/core/engine.js';
import { columnCenter, tileKey } from '../../src/core/obstacles.js';
import {
  SWING,
  carrierY,
  cartCycle,
  missLine,
  movingTargets,
  phaseCycle,
  ringFor,
  targetAt,
  targetCenter,
  targetsPassed,
} from '../../src/core/targets.js';

// Special targets (SS-11): pennants, swinging, cart-mounted and rider-carried targets.

const PX = SUB;
const TILE = RULES.tile * SUB;
const { swing, cart, carried, missRows } = RULES.targets;

/** @typedef {import('../../src/core/courseCheck.js').Placed} Placed */

/**
 * @param {string} kind
 * @param {number} col
 * @param {number} row
 * @param {number} [phase]
 * @returns {Placed}
 */
const target = (kind, col, row, phase) => ({
  kind,
  category: 'target',
  col,
  row,
  rows: kind === 'targetCart' ? 2 : 1,
  ...(phase === undefined ? {} : { phase }),
});

/** @param {...Placed} objects */
const courseOf = (...objects) => ({ objects: objects.sort((a, b) => a.row - b.row || a.col - b.col) });

/**
 * An arrow landing next tick at (x, y), fired at Trot with the crowd at ×1.
 * @param {number} x
 * @param {number} y
 * @returns {import('../../src/core/bow.js').Arrow}
 */
const arrowAt = (x, y) => ({
  side: -1,
  fromX: 176 * PX,
  fromY: 0,
  toX: x,
  toY: y,
  age: 0,
  flight: 1,
  pace: 'trot',
  crowd: 1,
});

/** @param {number} tick @param {number} [distance] */
const at = (tick, distance = 0) => ({ tick, distance });

describe('swinging targets', () => {
  const swinger = target('targetSwing', 1, 20, 0);
  const middle = 20 * TILE + TILE / 2;

  it('keeps an integer table of one full swing', () => {
    expect(SWING).toHaveLength(32);
    expect(Math.max(...SWING)).toBe(256);
    expect(Math.min(...SWING)).toBe(-256);
    for (const v of SWING) expect(Number.isInteger(v)).toBe(true);
  });

  it('moves only along the course, within its amplitude, reaching both ends, over one period', () => {
    const amp = swing.amplitudePx * PX;
    const ys = [];
    for (let tick = 0; tick < swing.periodTicks; tick += 1) {
      const c = targetCenter(swinger, at(tick));
      expect(c.x).toBe(columnCenter(1));
      expect(Math.abs(c.y - middle)).toBeLessThanOrEqual(amp);
      ys.push(c.y);
    }
    expect(Math.max(...ys)).toBe(middle + amp);
    expect(Math.min(...ys)).toBe(middle - amp);
    for (let tick = 0; tick < swing.periodTicks; tick += 1) {
      expect(targetCenter(swinger, at(tick + swing.periodTicks))).toEqual(targetCenter(swinger, at(tick)));
    }
  });

  it('swings out of step with a different phase', () => {
    const other = target('targetSwing', 9, 20, 30);
    const differs = Array.from({ length: swing.periodTicks }, (_, tick) => tick).some(
      (tick) => targetCenter(swinger, at(tick)).y !== targetCenter(other, at(tick)).y,
    );
    expect(differs).toBe(true);
  });

  it('runs on the tick, not the rider: a frozen rider sees it move', () => {
    expect(targetCenter(swinger, at(10, 500))).not.toEqual(targetCenter(swinger, at(20, 500)));
    expect(targetCenter(swinger, at(10, 0))).toEqual(targetCenter(swinger, at(10, 9999)));
  });

  it('draws its phase within one period', () => {
    expect(phaseCycle('targetSwing')).toBe(swing.periodTicks);
  });
});

describe('cart targets', () => {
  const wagon = target('targetCart', 9, 20, 0);
  const home = 20 * TILE + TILE; // the boundary between its two rows
  const travel = cart.travelRows * TILE;

  it('rolls up and down its column at a steady speed, turning at the ends, over one cycle', () => {
    const cycle = cartCycle();
    expect(phaseCycle('targetCart')).toBe(cycle);
    const ys = [];
    for (let tick = 0; tick <= cycle; tick += 1) {
      const c = targetCenter(wagon, at(tick));
      expect(c.x).toBe(columnCenter(9));
      expect(Math.abs(c.y - home)).toBeLessThanOrEqual(travel);
      ys.push(c.y);
    }
    expect(Math.min(...ys)).toBe(home - travel);
    expect(Math.max(...ys)).toBe(home + travel);
    expect(ys[cycle]).toBe(ys[0]);
    for (let i = 1; i < ys.length; i += 1) {
      const turning = ys[i] === home + travel || ys[i - 1] === home + travel;
      if (!turning) expect(Math.abs(ys[i] - ys[i - 1])).toBe(cart.speed);
    }
  });

  it('gives the same place for the same tick, and another phase another place', () => {
    expect(targetCenter(wagon, at(77))).toEqual(targetCenter(wagon, at(77)));
    expect(targetCenter(target('targetCart', 9, 20, 100), at(0))).toEqual(targetCenter(wagon, at(100)));
  });
});

describe('rider-carried targets', () => {
  const row = 40;
  const carrier = target('targetCarried', 2, row);
  const meet = row * TILE;
  const ride = carried.rideRows * TILE;

  it('waits until the rider is rideRows short of it', () => {
    const waiting = targetCenter(carrier, at(0, 0));
    expect(targetCenter(carrier, at(0, meet - ride))).toEqual(waiting);
    expect(targetCenter(carrier, at(99, meet - ride - 5 * TILE))).toEqual(waiting);
    expect(waiting.y).toBe(meet - (ride * carried.num) / carried.den + TILE / 2);
  });

  it('rides up its column, is level with its row at the meeting, and falls behind after', () => {
    let last = targetCenter(carrier, at(0, meet - ride)).y;
    for (let d = meet - ride + TILE; d <= meet + 10 * TILE; d += TILE) {
      const c = targetCenter(carrier, at(0, d));
      expect(c.x).toBe(columnCenter(2));
      const moved = c.y - last;
      expect(moved).toBeGreaterThan(0);
      expect(moved).toBeLessThan(TILE); // slower than the rider
      last = c.y;
    }
    expect(carrierY(row, meet)).toBe(meet);
    expect(targetCenter(carrier, at(0, meet + 10 * TILE)).y).toBeLessThan(meet + 10 * TILE);
  });

  it('runs on the rider, not the tick', () => {
    expect(targetCenter(carrier, at(1, meet))).toEqual(targetCenter(carrier, at(500, meet)));
  });

  it('has no phase', () => {
    expect(phaseCycle('targetCarried')).toBe(0);
    expect(phaseCycle('pennant')).toBe(0);
  });

  it('never crashes the rider riding past in the nearest lane', () => {
    const course = courseOf(target('targetCarried', 3, 12));
    let state = createState(1);
    const events = [];
    for (let i = 0; i < 600; i += 1) {
      const out = step(state, 0, course);
      state = out.state;
      events.push(...out.events);
    }
    expect(state.world.distance).toBeGreaterThan(20 * TILE);
    expect(events.filter((e) => e.type === 'crashed')).toEqual([]);
  });
});

describe('scored at the moment of impact', () => {
  it('needs a clock for a moving target', () => {
    expect(() => targetCenter(target('targetSwing', 1, 20, 0))).toThrow(/clock/);
    expect(targetCenter(target('pennant', 1, 20))).toEqual({ x: columnCenter(1), y: 20 * TILE + TILE / 2 });
  });

  it('finds a carrier far from its written row', () => {
    const carrier = target('targetCarried', 2, 60);
    const course = courseOf(carrier);
    const clock = at(0, 72 * TILE); // the rider is 12 rows past it, so it has ridden on 6
    const c = targetCenter(carrier, clock);
    expect(c.y - 60 * TILE).toBeGreaterThan(RULES.obstacles.lookRows * TILE);
    const hit = targetAt(course.objects, c.x + 3 * PX, c.y, clock);
    expect(hit?.target).toBe(carrier);
    expect(hit?.ring).toBe(ringFor('targetSmall', 3 * PX, 0).ring);
    expect(hit?.dx).toBe(3 * PX);
    expect(hit?.dy).toBe(0);
  });

  it('hits a swinging target where it is, not at its tile center', () => {
    const swinger = target('targetSwing', 1, 20, 0);
    const course = courseOf(swinger);
    const tick = swing.periodTicks / 4; // the far end of the swing
    const c = targetCenter(swinger, at(tick));
    expect(c.y).toBe(20 * TILE + TILE / 2 + swing.amplitudePx * PX);
    expect(targetAt(course.objects, c.x, c.y, at(tick))?.ring).toBe(10);
  });

  it('misses a cart aimed where it was at release once it has rolled farther than its radius', () => {
    const wagon = target('targetCart', 9, 20, 0);
    const course = courseOf(wagon);
    const then = targetCenter(wagon, at(0));
    const ticks = Math.ceil(((RULES.targets.kinds.targetCart.radius + 1) * PX) / cart.speed);
    expect(targetAt(course.objects, then.x, then.y, at(0))?.target).toBe(wagon);
    expect(targetAt(course.objects, then.x, then.y, at(ticks))).toBeNull();
  });

  it('picks the nearer center where a cart and a still butt overlap', () => {
    const wagon = target('targetCart', 9, 20, 0);
    const butt = target('targetLarge', 9, 15);
    const course = courseOf(wagon, butt);
    const clock = at(0); // the cart is at the low end of its stretch, row 19
    const c = targetCenter(wagon, clock);
    const b = targetCenter(butt);
    const y = c.y - 4 * PX; // between the two, nearer the cart
    expect(c.y - y).toBeLessThan(y - b.y);
    expect(targetAt(course.objects, c.x, y, clock)?.target).toBe(wagon);
  });

  it('scores a pennant at twice its ring in the engine', () => {
    const pennant = target('pennant', 1, 20);
    const course = courseOf(pennant);
    const c = targetCenter(pennant);
    const state = createState(1);
    const arrow = arrowAt(c.x + 2 * PX, c.y);
    const { events } = step({ ...state, arrows: [arrow] }, 0, course);
    const hit = events.find((e) => e.type === 'targetHit');
    expect(hit).toMatchObject({ kind: 'pennant', ring: 8, base: 16, points: 16 });
  });

  it('scores a swinging target in the engine where it is on the landing tick', () => {
    const swinger = target('targetSwing', 1, 20, 0);
    const course = courseOf(swinger);
    const state = { ...createState(1), tick: swing.periodTicks / 4 };
    const c = targetCenter(swinger, at(state.tick, state.world.distance));
    const arrow = arrowAt(c.x, c.y + PX);
    const { events } = step({ ...state, arrows: [arrow] }, 0, course);
    expect(events.find((e) => e.type === 'targetHit')).toMatchObject({
      kind: 'targetSwing',
      key: tileKey(swinger),
      ring: 10,
      dx: 0,
      dy: PX,
    });
  });
});

describe('moving targets and misses', () => {
  const swinger = target('targetSwing', 1, 20, 0);
  const wagon = target('targetCart', 9, 30, 0);
  const carrier = target('targetCarried', 2, 40);
  const butt = target('targetLarge', 8, 10);
  const course = courseOf(swinger, wagon, carrier, butt);

  it('lists the moving targets in course order, once per course', () => {
    expect(movingTargets(course.objects)).toEqual([swinger, wagon, carrier]);
    expect(movingTargets(course.objects)).toBe(movingTargets(course.objects));
  });

  it('puts each miss line missRows past the farthest the target reaches', () => {
    const rows = missRows * TILE;
    expect(missLine(swinger)).toBe(20 * TILE + TILE / 2 + swing.amplitudePx * PX + rows);
    expect(missLine(wagon)).toBe(30 * TILE + TILE + cart.travelRows * TILE + rows);
    // A carrier: the rider distance at which its center is missRows behind.
    const d = missLine(carrier);
    expect(d - targetCenter(carrier, at(0, d)).y).toBeGreaterThanOrEqual(rows);
    // (the center moves in half sub-pixels, rounded down, so two sub-px short it is not yet)
    expect(d - 2 - targetCenter(carrier, at(0, d - 2)).y).toBeLessThan(rows);
  });

  it('reports moving targets passed, in course order with the still ones', () => {
    expect(targetsPassed(course.objects, 0, 100 * TILE)).toEqual([butt, swinger, wagon, carrier]);
    const line = missLine(carrier);
    expect(targetsPassed(course.objects, line - 10, line)).toEqual([]);
    expect(targetsPassed(course.objects, line - 10, line + 1)).toEqual([carrier]);
  });

  it('keeps every moving target out of reach once missed, including after a respawn (config check)', () => {
    const { bow, crash } = RULES;
    const maxRadius = Math.max(...Object.values(RULES.targets.kinds).map((k) => k.radius));
    const reachBack = (maxRadius + bow.wobble.max) * PX;
    const respawn = (crash.respawnRows + 1) * TILE; // respawning floors to a row
    // Swinging and cart targets never pass their farthest point, so at the miss line they are
    // missRows behind the rider, exactly as a still target is.
    for (const t of [swinger, wagon]) {
      let far = -Infinity;
      for (let tick = 0; tick < Math.max(swing.periodTicks, cartCycle()); tick += 1) {
        far = Math.max(far, targetCenter(t, at(tick)).y);
      }
      expect(missLine(t) - far).toBe(missRows * TILE);
      expect(missLine(t) - respawn - far).toBeGreaterThanOrEqual(reachBack);
    }
    // A carrier moves back too when the rider respawns, so it comes no closer than a still target.
    const d = missLine(carrier);
    for (let back = 0; back <= respawn; back += TILE / 4) {
      expect(d - back - targetCenter(carrier, at(0, d - back)).y).toBeGreaterThanOrEqual(reachBack);
    }
    // And past the miss line the rider only pulls away.
    for (let ahead = 0; ahead <= 10 * TILE; ahead += TILE) {
      expect(d + ahead - targetCenter(carrier, at(0, d + ahead)).y).toBeGreaterThanOrEqual(missRows * TILE);
    }
  });
});
