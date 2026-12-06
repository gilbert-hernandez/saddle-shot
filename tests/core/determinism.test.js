import { describe, expect, it } from 'vitest';
import { createState, fingerprint, step } from '../../src/core/engine.js';
import { phaseCycle } from '../../src/core/targets.js';
import { autopilot } from '../../src/sim/autopilot.js';
import { rideState, rideTournament } from '../../src/sim/sim.js';
import { fixtureCourse } from './helpers.js';
import { SCRIPT_FINGERPRINT, SCRIPT_SEED, inputScript } from './script.js';

/** Every state and event list of a scripted run. */
function record(seed, masks) {
  let state = createState(seed);
  const states = [];
  const events = [];
  for (const mask of masks) {
    const out = step(state, mask);
    state = out.state;
    states.push(state);
    events.push(out.events);
  }
  return { state, states, events };
}

describe('determinism', () => {
  it('gives identical states and events at every tick for the same seed and inputs', () => {
    const a = record(SCRIPT_SEED, inputScript());
    const b = record(SCRIPT_SEED, inputScript());
    expect(a.states).toHaveLength(3600);
    expect(b.states).toEqual(a.states);
    expect(b.events).toEqual(a.events);
  });

  it('uses every pace, jumps and steers in the script', () => {
    const { events, states } = record(SCRIPT_SEED, inputScript());
    const flat = events.flat();
    expect(new Set(flat.filter((e) => e.type === 'paceChanged').map((e) => e.to))).toEqual(
      new Set(['trot', 'canter', 'gallop']),
    );
    expect(flat.some((e) => e.type === 'jumped')).toBe(true);
    expect(new Set(states.map((s) => s.rider.x)).size).toBeGreaterThan(100);
  });

  it('acts on the draw bits', () => {
    const plain = record(SCRIPT_SEED, inputScript(false));
    const drawn = record(SCRIPT_SEED, inputScript());
    expect(plain.state.quiver).toBe(12);
    expect(drawn.state.quiver).toBeLessThan(plain.state.quiver);
    expect(drawn.events.flat().some((e) => e.type === 'arrowLanded')).toBe(true);
  });

  it('gives the same score and target lists for the same seed and inputs', () => {
    const a = record(SCRIPT_SEED, inputScript());
    const b = record(SCRIPT_SEED, inputScript());
    const pick = ({ score, targetsHit, targetsMissed }) => ({ score, targetsHit, targetsMissed });
    expect(pick(b.state)).toEqual(pick(a.state));
    expect(a.state.targetsMissed.length).toBeGreaterThan(0);
  });

  it('matches the recorded fingerprint', () => {
    expect(fingerprint(record(SCRIPT_SEED, inputScript()).state)).toBe(SCRIPT_FINGERPRINT);
  });

  it('fingerprints different states differently', () => {
    expect(fingerprint(createState(1))).not.toBe(fingerprint(createState(2)));
  });
});

describe('determinism with special targets (SS-11)', () => {
  // One of each special target on a test course, ridden by the autopilot, which leads moving ones.
  const course = fixtureCourse(
    [
      '...........',
      '...........',
      '.T.........',
      '...........',
      '.........T.',
      '...........',
      '...........',
      '...........',
      '........t..',
      '..R........',
      '...........',
      '...........',
      '...........',
      '...........',
      '...........',
      '...........',
      '.........C.',
      '...........',
      '...........',
      '...........',
      '...........',
      '.S.........',
      '...........',
      '...........',
      '.......S...',
      '...........',
      '...........',
      '..P........',
      '...........',
      '........P..',
      '...........',
      '...........',
    ],
    { offset: 6 },
  );
  // Phases as a built course would have them.
  course.objects = course.objects.map((o, i) =>
    phaseCycle(o.kind) > 0 ? { ...o, phase: (i * 37) % phaseCycle(o.kind) } : o,
  );

  /** @param {number} seed */
  function ride(seed) {
    let state = createState(seed);
    const states = [];
    const events = [];
    for (let i = 0; i < 1500; i += 1) {
      const out = step(state, autopilot(state, course), course);
      state = out.state;
      states.push(state);
      events.push(...out.events);
    }
    return { state, states, events };
  }

  it('hits every kind of special target, the same way every time', () => {
    const a = ride(7);
    const b = ride(7);
    const hits = a.events.filter((e) => e.type === 'targetHit');
    const kinds = new Set(hits.map((e) => e.kind));
    for (const kind of ['pennant', 'targetSwing', 'targetCart', 'targetCarried', 'targetLarge']) {
      expect(kinds.has(kind), kind).toBe(true);
    }
    expect(b.events.filter((e) => e.type === 'targetHit')).toEqual(hits);
    expect(b.state.score).toBe(a.state.score);
    expect(fingerprint(b.state)).toBe(fingerprint(a.state));
    expect(b.states).toEqual(a.states);
  });
});

describe('determinism of a whole tournament (SS-12)', () => {
  // Whole test-bot tournaments run longer since the boxes were fitted to the art (SS-18).
  it('gives the same days, ranges, horseshoes, run score and result for the same run seed', { timeout: 60_000 }, () => {
    const a = rideTournament(4);
    const b = rideTournament(4);
    expect(b.tournament).toEqual(a.tournament);
    expect(b.rides.map((r) => fingerprint(r.state))).toEqual(a.rides.map((r) => fingerprint(r.state)));
    expect(b.ranges.map((r) => fingerprint(r.state))).toEqual(a.ranges.map((r) => fingerprint(r.state)));
    expect(a.tournament.days.length).toBeGreaterThan(1);
    expect(a.tournament.days[0].range).toBeDefined();
  });

  it('rides each day on the run seed, Day 1 exactly as a single run of Day 1', { timeout: 60_000 }, () => {
    const { rides } = rideTournament(4);
    expect(rides.every((r) => r.state.seed === 4)).toBe(true);
    expect(rides.map((r) => r.state.day)).toEqual(rides.map((_, i) => i + 1));
    expect(fingerprint(rides[0].state)).toBe(fingerprint(rideState(createState(4, 1)).state));
  });
});
