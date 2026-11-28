import { describe, expect, it } from 'vitest';
import { RULES } from '../src/config/rules.js';
import { createFixedStep } from '../src/util/fixedStep.js';

const sum = (stepper, frames) => frames.reduce((total, ms) => total + stepper.advance(ms), 0);

describe('fixed step', () => {
  it.each([
    ['8 ms', 8, 125],
    ['16.7 ms (60 Hz)', 1000 / 60, 60],
    ['33.3 ms (30 Hz)', 1000 / 30, 30],
  ])('runs 60 ticks per second of %s frames', (_name, ms, count) => {
    expect(sum(createFixedStep(), Array(count).fill(ms))).toBe(60);
  });

  it('runs 60 ticks over a second of mixed frames', () => {
    // 20 × 8 + 24 × 1000/60 + 12 × 1000/30 = 160 + 400 + 400 + 40 below
    const frames = [...Array(20).fill(8), ...Array(24).fill(1000 / 60), ...Array(12).fill(1000 / 30), 40];
    expect(frames.reduce((a, b) => a + b, 0)).toBeCloseTo(1000, 6);
    expect(sum(createFixedStep(), frames)).toBe(60);
  });

  it('caps a long stall and drops the rest', () => {
    const stepper = createFixedStep();
    expect(stepper.advance(2000)).toBe(RULES.maxTicksPerFrame);
    expect(stepper.advance(1000 / 60)).toBe(1);
  });

  it('forgets leftover time on reset', () => {
    const stepper = createFixedStep();
    expect(stepper.advance(10)).toBe(0);
    stepper.reset();
    expect(stepper.advance(10)).toBe(0);
    expect(stepper.advance(10)).toBe(1);
  });

  it('ignores negative frame times', () => {
    expect(createFixedStep().advance(-50)).toBe(0);
  });
});
