import { describe, expect, it } from 'vitest';
import { COURSE } from '../src/config/index.js';
import { afterTally, dayFrom } from '../src/util/runFlow.js';

describe('stub tournament flow', () => {
  it('goes to the next day after each tally until the last', () => {
    expect(afterTally(1, 7)).toEqual({ scene: 'CourseIntro', data: { day: 2 } });
    expect(afterTally(6, 7)).toEqual({ scene: 'CourseIntro', data: { day: 7 } });
  });

  it('ends in a won GameOver after the last day', () => {
    expect(afterTally(COURSE.days, COURSE.days)).toEqual({ scene: 'GameOver', data: { won: true } });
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
