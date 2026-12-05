import { describe, expect, it } from 'vitest';
import { createHitStop } from '../src/util/hitStop.js';

describe('hit-stop (SS-18)', () => {
  it('passes frame time straight through when not holding', () => {
    const hold = createHitStop();
    expect(hold.holding()).toBe(false);
    expect(hold.consume(16)).toBe(16);
  });

  it('keeps frame time from the engine until the hold is spent, then passes the rest on', () => {
    const hold = createHitStop();
    hold.start(80);
    expect(hold.consume(50)).toBe(0);
    expect(hold.holding()).toBe(true);
    expect(hold.consume(50)).toBe(20);
    expect(hold.holding()).toBe(false);
    expect(hold.consume(16)).toBe(16);
  });

  it('keeps the time left across frames with no time (a pause)', () => {
    const hold = createHitStop();
    hold.start(80);
    hold.consume(30);
    hold.consume(0);
    expect(hold.consume(60)).toBe(10);
  });

  it('does not shorten a hold already running', () => {
    const hold = createHitStop();
    hold.start(80);
    hold.consume(10);
    hold.start(20);
    expect(hold.consume(70)).toBe(0);
    expect(hold.holding()).toBe(false);
  });
});
