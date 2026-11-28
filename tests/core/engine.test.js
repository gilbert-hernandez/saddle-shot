import { describe, expect, it } from 'vitest';
import { RULES, RULES_VERSION } from '../../src/config/rules.js';
import { INPUT, createState, step } from '../../src/core/engine.js';
import { pressed, steerDirection } from '../../src/core/input.js';
import { deepFreeze, numbersIn, run } from './helpers.js';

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
    expect(RULES_VERSION).toBe(1);
    expect(state.rider.pace).toBe('trot');
    expect(state.world.distance).toBe(0);
  });

  it('holds only integers', () => {
    let state = createState(99);
    const masks = [INPUT.STEER_RIGHT, INPUT.SPUR, INPUT.JUMP, 0, INPUT.STEER_LEFT, INPUT.REIN];
    for (let i = 0; i < 600; i += 1) {
      state = step(state, masks[i % masks.length]).state;
      expect(numbersIn(state).every(Number.isInteger)).toBe(true);
    }
  });

  it('never changes the state it is given', () => {
    let state = createState(5);
    for (const mask of [INPUT.SPUR, INPUT.STEER_LEFT | INPUT.JUMP, 0, INPUT.REIN, INPUT.STEER_RIGHT]) {
      const before = structuredClone(state);
      const next = step(deepFreeze(state), mask).state;
      expect(state).toEqual(before);
      state = next;
    }
  });

  it('advances the tick and remembers the mask', () => {
    const { state } = step(createState(1), INPUT.STEER_LEFT);
    expect(state.tick).toBe(1);
    expect(state.held).toBe(INPUT.STEER_LEFT);
  });
});

describe('forced scrolling', () => {
  it('scrolls every tick at Trot speed with no input', () => {
    let state = createState(1);
    for (let i = 0; i < 600; i += 1) {
      const next = step(state, 0).state;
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
