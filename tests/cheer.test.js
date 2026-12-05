import { describe, expect, it } from 'vitest';
import { RULES } from '../src/config/index.js';
import { applyCrowd, createCrowd } from '../src/core/crowd.js';
import { crowdLevelUp } from '../src/view/cheer.js';

/** The events of moving a fresh crowd's meter from `from` by `delta`. */
function eventsFor(from, delta) {
  const events = [];
  applyCrowd({ ...createCrowd(), meter: from }, delta, delta > 0 ? 'hit' : 'crash', 0, events);
  return events;
}

describe('crowd level-up (SS-18)', () => {
  const { levelEvery } = RULES.crowd;

  it('is a meter rise that crosses into the next level', () => {
    expect(eventsFor(levelEvery - 1, 1).some(crowdLevelUp)).toBe(true);
  });

  it('is not a rise within a level', () => {
    expect(eventsFor(0, 1).some(crowdLevelUp)).toBe(levelEvery === 1);
  });

  it('is not a drop, nor any other event', () => {
    expect(eventsFor(levelEvery * 2, -levelEvery * 2).some(crowdLevelUp)).toBe(false);
    expect(crowdLevelUp({ type: 'volleyReady', tick: 0 })).toBe(false);
  });
});
