import { describe, expect, it } from 'vitest';
import { RULES, RULES_VERSION } from '../../src/config/rules.js';
import { INPUT, createState, step } from '../../src/core/engine.js';
import { pressed, steerDirection } from '../../src/core/input.js';
import { deepFreeze, numbersIn, run, emptyCourse } from './helpers.js';

// These tests ride open ground.
const ride = (state, input) => step(state, input, emptyCourse());

describe('input mask', () => {
  it('detects press edges', () => {
    expect(pressed(0, INPUT.SPUR, INPUT.SPUR)).toBe(true);
    expect(pressed(INPUT.SPUR, INPUT.SPUR, INPUT.SPUR)).toBe(false);
    expect(pressed(INPUT.SPUR, 0, INPUT.SPUR)).toBe(false);
  });

  it('cancels opposite steering', () => {
    expect(steerDirection(INPUT.STEER_LEFT)).toBe(-1);
    expect(steerDirection(INPUT.STEER_RIGHT)).toBe(1);
    expect(steerDirection(INPUT.STEER_LEFT | INPUT.STEER_RIGHT)).toBe(0);
    expect(steerDirection(0)).toBe(0);
  });
});

describe('engine state', () => {
  it('starts at tick 0, at Trot, with the current rules version', () => {
    const state = createState(1);
    expect(state.tick).toBe(0);
    expect(state.rulesVersion).toBe(RULES_VERSION);
    expect(RULES_VERSION).toBe(6);
    expect(state.rider.pace).toBe('trot');
    expect(state.world.distance).toBe(0);
  });

  it('holds only integers', () => {
    let state = createState(99);
    const masks = [INPUT.STEER_RIGHT, INPUT.SPUR, INPUT.JUMP, 0, INPUT.STEER_LEFT, INPUT.REIN];
    for (let i = 0; i < 600; i += 1) {
      state = ride(state, masks[i % masks.length]).state;
      expect(numbersIn(state).every(Number.isInteger)).toBe(true);
    }
  });

  it('never changes the state it is given', () => {
    let state = createState(5);
    for (const mask of [INPUT.SPUR, INPUT.STEER_LEFT | INPUT.JUMP, 0, INPUT.REIN, INPUT.STEER_RIGHT]) {
      const before = structuredClone(state);
      const next = ride(deepFreeze(state), mask).state;
      expect(state).toEqual(before);
      state = next;
    }
  });

  it('records the seed, day, horseshoes and a rider that is neither crashed nor invulnerable', () => {
    const state = createState(12345, 3);
    expect(state).toMatchObject({ seed: 12345, day: 3, horseshoes: RULES.horseshoes.start, over: false });
    expect(RULES.horseshoes.start).toBe(3);
    expect(state.rider).toMatchObject({ crash: 0, safe: 0 });
    expect(createState(1).day).toBe(1);
  });

  it.each([0, 8, 1.5])('rejects day %s', (day) => {
    expect(() => createState(1, day)).toThrow(`got ${day}`);
  });

  it('rides the course for its day and seed unless one is supplied', () => {
    // Day 1 for seed 12345, ridden with no input, meets something within a minute; open ground doesn't.
    const real = { state: createState(12345), crashed: false };
    for (let i = 0; i < 3600 && !real.crashed; i += 1) {
      const out = step(real.state, 0);
      real.state = out.state;
      real.crashed = out.events.some((e) => e.type === 'crashed');
    }
    expect(real.crashed).toBe(true);
    expect(run(createState(12345), 0, 3600).state.horseshoes).toBe(3);
  });

  it('starts with the horseshoes it is given (SS-12), and ends on the crash that takes the last', () => {
    let state = createState(12345, 4, { horseshoes: 2 });
    expect(state.horseshoes).toBe(2);
    let crashes = 0;
    for (let i = 0; i < 36_000 && !state.over; i += 1) {
      const out = step(state, 0);
      state = out.state;
      crashes += out.events.filter((e) => e.type === 'crashed').length;
    }
    expect(state.over).toBe(true);
    expect(crashes).toBe(2);
  });

  it.each([0, RULES.horseshoes.max + 1, 2.5])('rejects %s horseshoes', (horseshoes) => {
    expect(() => createState(1, 1, { horseshoes })).toThrow(`got ${horseshoes}`);
  });

  it('starts Day 1 from the seed itself, and each day of a seed from a different RNG state', () => {
    expect(createState(777, 1, { horseshoes: RULES.horseshoes.start })).toEqual(createState(777));
    expect(createState(777).rng).toBe(777);
    const rngs = [1, 2, 3, 4, 5, 6, 7].map((day) => createState(777, day).rng);
    expect(new Set(rngs).size).toBe(7);
  });

  it('advances the tick and remembers the mask', () => {
    const { state } = ride(createState(1), INPUT.STEER_LEFT);
    expect(state.tick).toBe(1);
    expect(state.held).toBe(INPUT.STEER_LEFT);
  });
});

describe('forced scrolling', () => {
  it('scrolls every tick at Trot speed with no input', () => {
    let state = createState(1);
    for (let i = 0; i < 600; i += 1) {
      const next = ride(state, 0).state;
      expect(next.world.distance - state.world.distance).toBe(RULES.paceSpeeds[0]);
      state = next;
    }
  });

  it('keeps scrolling when reined at Trot', () => {
    const { state, events } = run(createState(1), INPUT.REIN, 10);
    expect(state.rider.pace).toBe('trot');
    expect(events).toEqual([]);
    expect(state.world.distance).toBe(10 * RULES.paceSpeeds[0]);
  });
});
