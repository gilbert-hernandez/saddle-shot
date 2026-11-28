import { describe, expect, it } from 'vitest';
import { RULES, SUB } from '../../src/config/rules.js';
import { INPUT, createState, step } from '../../src/core/engine.js';
import { jumpHeight, steerBounds } from '../../src/core/rider.js';
import { trailBounds } from '../../src/core/world.js';
import { run, emptyCourse } from './helpers.js';

// These tests ride open ground.
const ride = (state, input) => step(state, input, emptyCourse());

const { acceleration, maxSpeed } = RULES.steer;

describe('steering', () => {
  it('keeps the rider inside the 3-tile trail (columns 4-6, x 128-224 px)', () => {
    expect(trailBounds()).toEqual({ left: 128 * SUB, right: 224 * SUB });
    expect(steerBounds()).toEqual({ min: 138 * SUB, max: 214 * SUB });
    expect(createState(1).rider.x).toBe(176 * SUB);
  });

  it('accelerates each tick up to the top speed', () => {
    let state = createState(1);
    let last = 0;
    for (let i = 0; i < 6; i += 1) {
      state = ride(state, INPUT.STEER_RIGHT).state;
      expect(state.rider.vx).toBe(Math.min(maxSpeed, last + acceleration));
      last = state.rider.vx;
    }
    // Long enough to reach the top speed, short enough not to hit the edge.
    const { state: fast } = run(createState(1), INPUT.STEER_RIGHT, Math.ceil(maxSpeed / acceleration));
    expect(fast.rider.vx).toBe(maxSpeed);
  });

  it('slows to a stop without reversing when released', () => {
    let state = run(createState(1), INPUT.STEER_LEFT, 8).state;
    expect(state.rider.vx).toBeLessThan(0);
    let last = state.rider.vx;
    for (let i = 0; i < 30; i += 1) {
      state = ride(state, 0).state;
      expect(state.rider.vx).toBeLessThanOrEqual(0);
      expect(state.rider.vx).toBeGreaterThanOrEqual(last);
      last = state.rider.vx;
    }
    expect(state.rider.vx).toBe(0);
  });

  it.each([
    ['left', INPUT.STEER_LEFT, 'min'],
    ['right', INPUT.STEER_RIGHT, 'max'],
  ])('stops at the %s trail edge with zero sideways speed', (_name, mask, bound) => {
    let state = createState(1);
    const { min, max } = steerBounds();
    for (let i = 0; i < 600; i += 1) {
      state = ride(state, mask).state;
      expect(state.rider.x).toBeGreaterThanOrEqual(min);
      expect(state.rider.x).toBeLessThanOrEqual(max);
    }
    expect(state.rider.x).toBe(steerBounds()[bound]);
    expect(state.rider.vx).toBe(0);
  });

  it('treats both directions as neither', () => {
    const both = run(createState(1), INPUT.STEER_LEFT | INPUT.STEER_RIGHT, 60).state;
    const none = run(createState(1), 0, 60).state;
    expect(both.rider).toEqual(none.rider);
  });
});

describe('pace', () => {
  it('acts once on a held spur', () => {
    const { state, events } = run(createState(1), INPUT.SPUR, 60);
    expect(state.rider.pace).toBe('canter');
    expect(events).toEqual([{ type: 'paceChanged', tick: 0, from: 'trot', to: 'canter' }]);
  });

  it('spurs twice to Gallop and eases the speed up to the Gallop speed', () => {
    let state = ride(createState(1), INPUT.SPUR).state;
    state = ride(state, 0).state;
    const out = ride(state, INPUT.SPUR);
    expect(out.events).toEqual([{ type: 'paceChanged', tick: 2, from: 'canter', to: 'gallop' }]);
    state = out.state;
    let last = state.rider.speed;
    expect(last).toBeLessThan(RULES.paceSpeeds[2]);
    while (state.rider.speed < RULES.paceSpeeds[2]) {
      state = ride(state, 0).state;
      expect(state.rider.speed - last).toBeLessThanOrEqual(RULES.paceEasing);
      expect(state.rider.speed).toBeGreaterThan(last);
      last = state.rider.speed;
    }
    state = run(state, 0, 30).state;
    expect(state.rider.speed).toBe(RULES.paceSpeeds[2]);
  });

  it('eases back down after a rein', () => {
    let state = run(createState(1), INPUT.SPUR, 1).state;
    state = run(state, 0, 60).state;
    expect(state.rider.speed).toBe(RULES.paceSpeeds[1]);
    const out = ride(state, INPUT.REIN);
    expect(out.events).toEqual([{ type: 'paceChanged', tick: 61, from: 'canter', to: 'trot' }]);
    state = run(out.state, 0, 60).state;
    expect(state.rider.speed).toBe(RULES.paceSpeeds[0]);
  });

  it('does nothing on a spur at Gallop', () => {
    let state = createState(1);
    for (let i = 0; i < 2; i += 1) state = run(run(state, INPUT.SPUR, 1).state, 0, 1).state;
    expect(state.rider.pace).toBe('gallop');
    const out = ride(state, INPUT.SPUR);
    expect(out.state.rider.pace).toBe('gallop');
    expect(out.events).toEqual([]);
  });

  it('cancels spur and rein pressed on the same tick', () => {
    const out = ride(createState(1), INPUT.SPUR | INPUT.REIN);
    expect(out.state.rider.pace).toBe('trot');
    expect(out.events).toEqual([]);
  });
});

describe('jump', () => {
  const { airTicks, cooldownTicks } = RULES.jump;

  it('is airborne for exactly the configured ticks, with an arc that ends at zero', () => {
    let out = ride(createState(1), INPUT.JUMP);
    expect(out.events).toEqual([{ type: 'jumped', tick: 0 }]);
    let airborne = 0;
    const heights = [];
    while (out.state.rider.air > 0) {
      airborne += 1;
      heights.push(out.state.rider.height);
      out = ride(out.state, 0);
    }
    expect(airborne).toBe(airTicks);
    expect(out.events).toEqual([{ type: 'landed', tick: airTicks }]);
    expect(out.state.rider.height).toBe(0);
    expect(heights.every((h) => h > 0)).toBe(true);
    expect(Math.max(...heights)).toBe(heights[airTicks >> 1]);
    expect(Math.max(...heights)).toBeLessThanOrEqual(RULES.jump.peakHeight * SUB);
    expect(jumpHeight(0)).toBe(0);
  });

  it('ignores jump presses in the air and during the cooldown', () => {
    let state = ride(createState(1), INPUT.JUMP).state;
    const events = [];
    // Tap jump every other tick until two ticks before the cooldown ends.
    for (let i = 1; i < airTicks + cooldownTicks - 1; i += 1) {
      const out = ride(state, i % 2 ? 0 : INPUT.JUMP);
      events.push(...out.events);
      state = out.state;
    }
    expect(events).toEqual([{ type: 'landed', tick: airTicks }]);
    expect(state.rider.cooldown).toBeGreaterThan(0);
    // Jump held from inside the cooldown doesn't fire when it ends; a new press does.
    const held = run(state, INPUT.JUMP, cooldownTicks + 5);
    expect(held.events).toEqual([]);
    state = run(state, 0, cooldownTicks).state;
    expect(state.rider.cooldown).toBe(0);
    expect(ride(state, INPUT.JUMP).events).toEqual([{ type: 'jumped', tick: state.tick }]);
  });

  it('keeps steering and pace working in the air', () => {
    let state = ride(createState(1), INPUT.JUMP).state;
    const x = state.rider.x;
    const out = ride(state, INPUT.STEER_RIGHT | INPUT.SPUR);
    state = out.state;
    expect(state.rider.air).toBeGreaterThan(0);
    expect(state.rider.x).toBeGreaterThan(x);
    expect(state.rider.pace).toBe('canter');
  });

  it('has no events on a quiet tick', () => {
    expect(ride(createState(1), 0).events).toEqual([]);
    expect(ride(createState(1), INPUT.STEER_LEFT | INPUT.STEER_RIGHT).events).toEqual([]);
  });
});
