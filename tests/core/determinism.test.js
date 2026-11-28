import { describe, expect, it } from 'vitest';
import { createState, fingerprint, step } from '../../src/core/engine.js';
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
