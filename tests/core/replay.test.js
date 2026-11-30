import { describe, expect, it } from 'vitest';
import { createState, fingerprint, step } from '../../src/core/engine.js';
import { courseOutcome, createInputLog, inputTicks, playRide, recordInput } from '../../src/core/replay.js';
import { addRideEvents, createRideStats } from '../../src/core/stats.js';
import { SCRIPT_FINGERPRINT, SCRIPT_SEED, inputScript } from './script.js';

// Recorded inputs (SS-14): one run-length encoded mask per tick, replayed exactly.

describe('input log', () => {
  it('run-length encodes masks', () => {
    const log = createInputLog();
    for (let i = 0; i < 30; i += 1) recordInput(log, 0);
    for (let i = 0; i < 12; i += 1) recordInput(log, 16);
    for (let i = 0; i < 5; i += 1) recordInput(log, 0);
    expect(log).toEqual([
      [0, 30],
      [16, 12],
      [0, 5],
    ]);
    expect(inputTicks(log)).toBe(47);
  });

  it('starts empty', () => {
    expect(createInputLog()).toEqual([]);
    expect(inputTicks([])).toBe(0);
  });
});

describe('playRide', () => {
  it('replays a recorded script to the same state and stats as stepping it', () => {
    let state = createState(SCRIPT_SEED);
    let stats = createRideStats();
    const log = createInputLog();
    for (const mask of inputScript()) {
      recordInput(log, mask);
      const out = step(state, mask);
      state = out.state;
      stats = addRideEvents(stats, out.events);
    }
    const replayed = playRide(createState(SCRIPT_SEED), log);
    expect(fingerprint(replayed.state)).toBe(SCRIPT_FINGERPRINT);
    expect(replayed.state).toEqual(state);
    expect(replayed.stats).toEqual(stats);
  });

  it('leaves the start state alone with no inputs', () => {
    const start = createState(1);
    const { state, stats } = playRide(start, []);
    expect(state).toBe(start);
    expect(stats).toEqual(createRideStats());
  });

  it('is where courseOutcome lives now', () => {
    expect(courseOutcome({ finished: true, over: false, rider: { crash: 0 }, arrows: [] })).toBe('finished');
  });
});
