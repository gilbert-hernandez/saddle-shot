import { describe, expect, it } from 'vitest';
import { RULES, SUB } from '../../src/config/rules.js';
import { INPUT, createState, step } from '../../src/core/engine.js';
import { fixtureCourse, run } from './helpers.js';

// Crashes, respawns, horseshoes and mud, each on a one-obstacle fixture course. Fixtures start 10
// rows in (320 px), so the rider, starting in the middle lane (column 6), has a run-up.

const TILE = 32 * SUB;
const LANES = { left: 144 * SUB, middle: 176 * SUB, right: 208 * SUB };
const ROW = 10 * TILE;

/** A state in a lane. */
function inLane(lane, seed = 1) {
  const state = createState(seed);
  return { ...state, rider: { ...state.rider, x: LANES[lane] } };
}

/** Ride with `input` until `until(state, events)` or `max` ticks; returns the state and all events. */
function rideUntil(state, course, until, { input = 0, max = 1200 } = {}) {
  const events = [];
  for (let i = 0; i < max; i += 1) {
    const out = step(state, input, course);
    state = out.state;
    events.push(...out.events);
    if (until(state, out.events)) break;
  }
  return { state, events };
}

const crashed = (_s, events) => events.some((e) => e.type === 'crashed');
const types = (events) => events.map((e) => e.type);

/** Ride to `px` short of the row, then jump. */
function jumpBefore(state, course, px) {
  const reached = rideUntil(state, course, (s) => s.world.distance >= ROW - px * SUB).state;
  return step(reached, INPUT.JUMP, course);
}

describe('still obstacles', () => {
  it.each(['h', 'f', 'b', 'c', 'q'])('crashes when riding into %s on the ground', (symbol) => {
    const kind = { h: 'hay', f: 'fence', b: 'barrel', c: 'cart', q: 'squire' }[symbol];
    const rows = symbol === 'c' ? ['...........', '.....c.....'] : ['.....c.....'.replace('c', symbol)];
    const course = fixtureCourse(rows);
    const { state, events } = rideUntil(inLane('middle'), course, crashed);
    const crash = events.find((e) => e.type === 'crashed');
    expect(crash).toEqual({ type: 'crashed', tick: state.tick - 1, kind, horseshoes: 2 });
    expect(state.horseshoes).toBe(2);
    expect(state.rider.crash).toBe(RULES.crash.ticks);
    // The hit comes as the boxes first overlap: the rider's front reaching the box's bottom (SS-18:
    // boxes fitted to the art, so a fence's rail sits mid-row), on the tick that rides past it.
    const meet = ROW + (RULES.obstacles.boxes[kind].bottom - RULES.obstacles.rider.front) * SUB;
    expect(state.world.distance).toBeGreaterThan(meet);
    expect(state.world.distance).toBeLessThanOrEqual(meet + RULES.paceSpeeds[0]);
  });

  it.each(['h', 'b', 'c', 'q'])('lets the rider pass %s in the next lane', (symbol) => {
    const course = fixtureCourse(['...........', '.....c.....'.replace('c', symbol)]);
    const { events } = run(inLane('left'), 0, 600, course);
    expect(types(events)).not.toContain('crashed');
    expect(types(run(inLane('right'), 0, 600, course).events)).not.toContain('crashed');
  });

  it.each(['h', 'f'])('clears %s in the air', (symbol) => {
    const course = fixtureCourse(['.....c.....'.replace('c', symbol)]);
    const out = jumpBefore(inLane('middle'), course, 14);
    expect(types(out.events)).toContain('jumped');
    expect(types(run(out.state, 0, 400, course).events)).not.toContain('crashed');
  });

  it.each(['b', 'q'])('crashes on %s even in the air', (symbol) => {
    const course = fixtureCourse(['.....c.....'.replace('c', symbol)]);
    const out = jumpBefore(inLane('middle'), course, 14);
    const { events } = rideUntil(out.state, course, crashed);
    expect(types(events)).toContain('crashed');
  });

  it('crashes when landing on a fence', () => {
    // Jump far too early: the rider lands before the fence.
    const course = fixtureCourse(['.....f.....']);
    const out = jumpBefore(inLane('middle'), course, 120);
    const { events } = rideUntil(out.state, course, crashed);
    expect(types(events)).toEqual(['landed', 'crashed']);
  });

  it('ignores pickups', () => {
    const course = fixtureCourse(['.....a.....']);
    expect(run(inLane('middle'), 0, 600, course).events).toEqual([]);
  });
});

describe('crash and respawn', () => {
  const course = fixtureCourse(['.....b.....']);
  const crash = () => rideUntil(inLane('middle'), course, crashed, { input: INPUT.SPUR });

  it('freezes the rider and the world, ignoring input, for the crash ticks', () => {
    const at = crash().state;
    const frozen = run(at, INPUT.STEER_LEFT | INPUT.SPUR | INPUT.JUMP, RULES.crash.ticks - 1, course);
    expect(frozen.events).toEqual([]);
    expect(frozen.state.world).toEqual(at.world);
    expect({ ...frozen.state.rider, crash: 0 }).toEqual({ ...at.rider, crash: 0 });
    expect(frozen.state.rider.crash).toBe(1);
  });

  it('restarts rows back, at Trot, in the nearest lane center, invulnerable', () => {
    const at = crash().state;
    const nudged = { ...at, rider: { ...at.rider, x: LANES.middle + 3 * SUB, pace: 'canter' } };
    const { state, events } = run(nudged, 0, RULES.crash.ticks, course);
    expect(events).toEqual([{ type: 'respawned', tick: state.tick - 1 }]);
    const expected = Math.floor((at.world.distance - RULES.crash.respawnRows * TILE) / TILE) * TILE;
    expect(state.world.distance).toBe(expected);
    expect(state.rider).toMatchObject({
      x: LANES.middle,
      vx: 0,
      pace: 'trot',
      speed: RULES.paceSpeeds[0],
      air: 0,
      height: 0,
      cooldown: 0,
      crash: 0,
      safe: RULES.crash.safeTicks,
    });
  });

  it('never restarts before the course start', () => {
    const near = fixtureCourse(['.....b.....'], { offset: 1 });
    const at = rideUntil(inLane('middle'), near, crashed).state;
    expect(run(at, 0, RULES.crash.ticks, near).state.world.distance).toBe(0);
  });

  it('passes back through the same obstacle while invulnerable, and stays safe until clear', () => {
    const respawned = run(crash().state, 0, RULES.crash.ticks, course).state;
    let state = respawned;
    let safeAtBarrel = 0;
    const events = [];
    for (let i = 0; i < 400; i += 1) {
      const out = step(state, 0, course);
      events.push(...out.events);
      state = out.state;
      if (state.world.distance > ROW - 4 * SUB && state.world.distance < ROW + 24 * SUB) {
        safeAtBarrel = Math.max(safeAtBarrel, state.rider.safe);
      }
    }
    expect(types(events)).not.toContain('crashed');
    expect(safeAtBarrel).toBeGreaterThan(0);
    expect(state.rider.safe).toBe(0);
  });

  it('extends invulnerability while the rider is still in an obstacle', () => {
    const at = crash().state;
    const inside = { ...at, rider: { ...at.rider, crash: 0, safe: 1 } };
    // Put the rider right on the barrel with one tick of safety left.
    const onBarrel = { ...inside, world: { distance: ROW + 8 * SUB } };
    expect(step(onBarrel, 0, course).state.rider.safe).toBe(1);
  });

  it('fires no press edge for a key held through the crash', () => {
    const at = rideUntil(inLane('middle'), course, crashed).state;
    const held = run(at, INPUT.SPUR, RULES.crash.ticks + 5, course);
    expect(types(held.events)).toEqual(['respawned']);
    expect(held.state.rider.pace).toBe('trot');
  });
});

describe('horseshoes', () => {
  const walls = fixtureCourse(['.....b.....']);

  /** Crash, wait out the crash and the invulnerability, step back in front of the barrel, repeat. */
  function crashTimes(n) {
    let state = inLane('middle');
    const events = [];
    for (let i = 0; i < n; i += 1) {
      state = { ...state, world: { distance: 0 }, rider: { ...state.rider, safe: 0, x: LANES.middle } };
      const out = rideUntil(state, walls, crashed);
      state = out.state;
      events.push(...out.events);
      if (state.over) break;
      const wait = run(state, 0, RULES.crash.ticks, walls);
      state = wait.state;
      events.push(...wait.events);
    }
    return { state, events };
  }

  it('ends the run on the third crash with crashed and outOfHorseshoes on that tick', () => {
    const { state, events } = crashTimes(3);
    expect(state.horseshoes).toBe(0);
    expect(state.over).toBe(true);
    const last = events.slice(-2);
    expect(last).toEqual([
      { type: 'crashed', tick: last[0].tick, kind: 'barrel', horseshoes: 0 },
      { type: 'outOfHorseshoes', tick: last[0].tick },
    ]);
    expect(types(events).filter((t) => t === 'crashed')).toHaveLength(3);
  });

  it('changes nothing but the crash timer once the run is over', () => {
    const over = crashTimes(3).state;
    let state = over;
    const masks = [INPUT.STEER_LEFT | INPUT.SPUR, INPUT.JUMP, 0, INPUT.STEER_RIGHT, INPUT.REIN];
    for (let i = 0; i < 600; i += 1) {
      const out = step(state, masks[i % masks.length], walls);
      expect(out.events).toEqual([]);
      state = out.state;
      expect(state.world).toEqual(over.world);
      expect(state.horseshoes).toBe(0);
      expect(state.rider.x).toBe(over.rider.x);
    }
    expect(state.rider.crash).toBe(0);
    expect(state.over).toBe(true);
  });
});

describe('mud', () => {
  const mud = fixtureCourse(['.....~.....']);

  it('caps the speed on mud at Gallop, then eases back', () => {
    const gallop = run(inLane('middle'), INPUT.SPUR, 1, mud).state;
    const fast = run(run(gallop, 0, 1, mud).state, INPUT.SPUR, 1, mud).state;
    const { state, events } = rideUntil(fast, mud, (_s, ev) => ev.some((e) => e.type === 'enteredMud'));
    expect(types(events)).toContain('enteredMud');
    expect(state.rider.speed).toBe(RULES.mud.speed);
    expect(types(events)).not.toContain('crashed');
    // Still capped a few ticks later, then back toward Gallop once clear.
    expect(run(state, 0, 5, mud).state.rider.speed).toBe(RULES.mud.speed);
    const later = run(state, 0, 200, mud);
    expect(later.state.rider.speed).toBe(RULES.paceSpeeds[2]);
    expect(types(later.events)).toEqual([]);
    expect(RULES.mud.speed).toBeGreaterThan(0);
    expect(RULES.mud.speed).toBeLessThan(RULES.paceSpeeds[0]);
  });

  it('slows a Trot too', () => {
    const { state } = rideUntil(inLane('middle'), mud, (_s, ev) => ev.some((e) => e.type === 'enteredMud'));
    expect(state.rider.speed).toBe(RULES.mud.speed);
  });

  it('does nothing to a rider jumping over it', () => {
    const out = jumpBefore(inLane('middle'), mud, 14);
    const { state, events } = run(out.state, 0, 30, mud);
    expect(types(events)).not.toContain('enteredMud');
    expect(state.rider.speed).toBe(RULES.paceSpeeds[0]);
  });

  it('reports each patch once', () => {
    const two = fixtureCourse(['.....~.....', '...........', '...........', '.....~.....']);
    const { events } = run(inLane('middle'), 0, 600, two);
    expect(types(events)).toEqual(['enteredMud', 'enteredMud']);
  });
});
