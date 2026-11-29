import { describe, expect, it } from 'vitest';
import { COURSE } from '../src/config/index.js';
import { RULES } from '../src/config/rules.js';
import { createTournament, endDay, endRange, startDay, startRange } from '../src/core/tournament.js';
import { FLOW } from '../src/config/flow.js';
import { afterCourse, afterRange, courseOutcome, seedFrom, tallyLines, tournamentFrom } from '../src/util/runFlow.js';

/** End the tournament's current range: finished with `score`, or ended on a crash. */
const rangeOver = (t, score = 0, finished = false) => {
  const state = startRange(t);
  return endRange(t, finished ? { ...state, score, finished: true } : { ...state, score, over: true });
};

describe('tournament flow (SS-12)', () => {
  it('passes on the tournament it is given', () => {
    const t = { ...createTournament(9), day: 3, score: 80 };
    expect(tournamentFrom({ tournament: t }, 1)).toBe(t);
  });

  it('starts a run on the seed at a day, horseshoes and score from scene data', () => {
    expect(tournamentFrom(undefined, 5)).toEqual(createTournament(5));
    expect(tournamentFrom({ day: 4, horseshoes: 2, score: 140 }, 5)).toEqual({
      ...createTournament(5),
      day: 4,
      horseshoes: 2,
      score: 140,
    });
  });

  it("places a run at a day's Bonus Range from scene data (SS-13)", () => {
    const t = tournamentFrom({ day: 3, horseshoes: 2, score: 50, stage: 'range' }, 5);
    expect(t).toMatchObject({ day: 3, stage: 'range', horseshoes: 2, score: 50 });
    expect(t.days).toEqual([{ day: 3, score: 0, finished: true, clean: false, bonus: 0, horseshoes: 2 }]);
    expect(startRange(t)).toMatchObject({ range: true, day: 3, horseshoes: 2 });
    expect(rangeOver(t, 10)).toMatchObject({ day: 4, stage: 'course', score: 60 });
  });

  it('ignores scene data out of range', () => {
    for (const data of [{ day: 0 }, { day: 8 }, { horseshoes: 0 }, { horseshoes: 6 }, { score: -1 }, { score: 1.5 }]) {
      const t = tournamentFrom(data, 5);
      expect([t.day, t.horseshoes, t.score]).toEqual([1, RULES.horseshoes.start, 0]);
    }
  });

  it('goes to the Bonus Range after a course, Day 7 too, and to the end screen once the run is lost', () => {
    const t = createTournament(1);
    const atRange = endDay(t, { ...startDay(t), finished: true });
    expect(afterCourse(atRange)).toEqual({ scene: 'BonusRange', data: { tournament: atRange } });
    const day2 = rangeOver(atRange);
    const lost = endDay(day2, { ...startDay(day2), over: true, horseshoes: 0 });
    expect(afterCourse(lost)).toEqual({ scene: 'GameOver', data: { tournament: lost } });
    let t7 = createTournament(1);
    while (t7.day < COURSE.days) t7 = rangeOver(endDay(t7, { ...startDay(t7), finished: true }));
    const course7 = endDay(t7, { ...startDay(t7), finished: true });
    expect(afterCourse(course7).scene).toBe('BonusRange');
  });

  it("goes to the Tally after a Bonus Range, and to the end screen after Day 7's (SS-13)", () => {
    const t = createTournament(1);
    const day2 = rangeOver(endDay(t, { ...startDay(t), finished: true }));
    expect(afterRange(day2)).toEqual({ scene: 'Tally', data: { tournament: day2 } });
    let won = createTournament(1);
    while (won.result === null) won = rangeOver(endDay(won, { ...startDay(won), finished: true }));
    expect(afterRange(won)).toEqual({ scene: 'GameOver', data: { tournament: won } });
    expect(won.day).toBe(COURSE.days);
  });
});

describe('tally lines (SS-12)', () => {
  const finish = (t, score, crashes = 0) => {
    const state = startDay(t);
    return endDay(t, { ...state, score, horseshoes: state.horseshoes - crashes, finished: true });
  };

  it('shows the day score, the clean-course horseshoe, the Bonus Range and the run score', () => {
    const day1 = rangeOver(finish(createTournament(1), 140), 85, true);
    expect(tallyLines(day1, FLOW.tally)).toEqual([
      'DAY SCORE 140',
      'CLEAN COURSE +1 HORSESHOE',
      'BONUS RANGE 285',
      'RANGE FINISH +200',
      'RUN SCORE 425',
    ]);
    const day2 = rangeOver(finish({ ...day1, score: 225 }, 60, 1), 30);
    expect(tallyLines(day2, FLOW.tally)).toEqual([
      'DAY SCORE 60',
      'CLEAN COURSE NO',
      'BONUS RANGE 30',
      'RANGE FINISH NO',
      'RUN SCORE 315',
    ]);
  });

  it('leaves the range lines out before the range is ridden', () => {
    const atRange = finish(createTournament(1), 140);
    expect(tallyLines(atRange, FLOW.tally)).toEqual(['DAY SCORE 140', 'CLEAN COURSE +1 HORSESHOE', 'RUN SCORE 140']);
  });

  it('says YES for a clean course that found the run already at the cap', () => {
    const full = { ...createTournament(1), day: 2, horseshoes: RULES.horseshoes.max };
    expect(tallyLines(finish(full, 10), FLOW.tally)[1]).toBe('CLEAN COURSE YES');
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
