import { describe, expect, it } from 'vitest';
import { nextHoof } from '../src/audio/hoofbeats.js';
import { SOUND } from '../src/config/index.js';

const state = (pace, rider = {}, flags = {}) => ({
  rider: { pace, air: 0, crash: 0, ...rider },
  over: false,
  finished: false,
  ...flags,
});

/** The hoof sounds played over `ticks` ticks of the same state. */
function ride(s, ticks, counter = 0) {
  const played = [];
  for (let i = 0; i < ticks; i += 1) {
    const out = nextHoof(counter, s);
    counter = out.counter;
    if (out.sound) played.push({ tick: i, sound: out.sound });
  }
  return { played, counter };
}

describe('hoofbeats', () => {
  it('plays the pace sound once per stride at each pace', () => {
    for (const pace of ['trot', 'canter', 'gallop']) {
      const { ticks, sound } = SOUND.strides[pace];
      const { played } = ride(state(pace), ticks * 3);
      expect(played.map((p) => p.tick)).toEqual([ticks - 1, 2 * ticks - 1, 3 * ticks - 1]);
      expect(new Set(played.map((p) => p.sound))).toEqual(new Set([sound]));
    }
  });

  it('beats more often at a Gallop than at a Trot', () => {
    expect(ride(state('gallop'), 300).played.length).toBeGreaterThan(ride(state('trot'), 300).played.length);
  });

  it('is silent in the air, in a crash and once the ride is over', () => {
    const silent = [
      state('canter', { air: 5 }),
      state('canter', { crash: 30 }),
      state('canter', {}, { over: true }),
      state('canter', {}, { finished: true }),
      state('canter', {}, { timeUp: true }),
    ];
    for (const s of silent) expect(ride(s, 200).played).toEqual([]);
  });

  it('restarts the stride after a landing', () => {
    const { ticks } = SOUND.strides.trot;
    const before = ride(state('trot'), ticks - 1);
    expect(before.played).toEqual([]);
    const air = ride(state('trot', { air: 3 }), 1, before.counter);
    expect(air.counter).toBe(0);
    const after = ride(state('trot'), ticks, air.counter);
    expect(after.played.map((p) => p.tick)).toEqual([ticks - 1]);
  });
});
