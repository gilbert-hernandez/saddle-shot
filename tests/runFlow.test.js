import { describe, expect, it } from 'vitest';
import { COURSE } from '../src/config/index.js';
import { afterTally, courseOutcome, dayFrom, seedFrom } from '../src/util/runFlow.js';

describe('stub tournament flow', () => {
  it('goes to the next day after each tally until the last', () => {
    expect(afterTally(1, 7)).toEqual({ scene: 'CourseIntro', data: { day: 2 } });
    expect(afterTally(6, 7)).toEqual({ scene: 'CourseIntro', data: { day: 7 } });
  });

  it('ends in a won GameOver after the last day', () => {
    expect(afterTally(COURSE.days, COURSE.days)).toEqual({
      scene: 'GameOver',
      data: { result: 'won', score: 0, day: COURSE.days },
    });
  });

  it('walks all 7 days from Day 1', () => {
    const scenes = [];
    let day = 1;
    for (;;) {
      const next = afterTally(day, COURSE.days);
      scenes.push(next.scene);
      if (next.scene !== 'CourseIntro') break;
      day = next.data.day;
    }
    expect(scenes).toEqual([...Array(6).fill('CourseIntro'), 'GameOver']);
  });

  it('defaults to Day 1', () => {
    expect(dayFrom(undefined)).toBe(1);
    expect(dayFrom({ day: 0 })).toBe(1);
    expect(dayFrom({ day: 3 })).toBe(3);
  });
});

describe('course outcome', () => {
  const riding = { finished: false, over: false, rider: { crash: 0 }, arrows: [] };

  it('keeps the course running while riding', () => {
    expect(courseOutcome(riding)).toBeNull();
  });

  it('waits for the last crash to play out', () => {
    expect(courseOutcome({ ...riding, over: true, rider: { crash: 12 } })).toBeNull();
    expect(courseOutcome({ ...riding, over: true })).toBe('out');
  });

  it('waits for arrows in flight', () => {
    expect(courseOutcome({ ...riding, finished: true, arrows: [{}] })).toBeNull();
    expect(courseOutcome({ ...riding, over: true, arrows: [{}] })).toBeNull();
    expect(courseOutcome({ ...riding, finished: true })).toBe('finished');
  });
});

describe('seed from the URL', () => {
  it('reads an unsigned 32-bit seed in development', () => {
    expect(seedFrom('?seed=12345', true, 7)).toBe(12345);
    expect(seedFrom('?seed=0', true, 7)).toBe(0);
    expect(seedFrom('?x=1&seed=4294967295', true, 7)).toBe(4294967295);
  });

  it('falls back for anything else', () => {
    for (const search of ['', '?seed=', '?seed=-1', '?seed=1.5', '?seed=abc', '?seed=4294967296', '?seed=1e3']) {
      expect(seedFrom(search, true, 7)).toBe(7);
    }
  });

  it('ignores the seed outside development', () => {
    expect(seedFrom('?seed=12345', false, 7)).toBe(7);
  });
});
