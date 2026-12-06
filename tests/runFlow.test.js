import { describe, expect, it } from 'vitest';
import { COURSE } from '../src/config/index.js';
import { RULES } from '../src/config/rules.js';
import { createTournament, endDay, endRange, startDay, startRange } from '../src/core/tournament.js';
import { FLOW } from '../src/config/flow.js';
import { rideTournament } from '../src/sim/sim.js';
import {
  afterCourse,
  afterRange,
  courseOutcome,
  endBreakdown,
  rideHandover,
  seedFrom,
  tallyLines,
  tournamentFrom,
} from '../src/util/runFlow.js';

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
      recordable: false,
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

  it('hands a ride over with its inputs and stats, or without them once edited (SS-14)', () => {
    const inputs = [[0, 3]];
    const stats = { landed: 0, hits: 0, bullseyes: 0, deadCenters: 0, crowdPeak: 1, paceBonus: 0 };
    expect(rideHandover(inputs, stats, false)).toEqual({ inputs, stats });
    expect(rideHandover(inputs, stats, true)).toBeUndefined();
    const t = createTournament(1);
    expect(endDay(t, { ...startDay(t), finished: true }, rideHandover(inputs, stats, true)).recordable).toBe(false);
  });

  it('is recordable only when it starts as a new Day 1 run (SS-14)', () => {
    expect(tournamentFrom(undefined, 5).recordable).toBe(true);
    expect(tournamentFrom({ day: 1 }, 5).recordable).toBe(true);
    expect(tournamentFrom({ day: 2 }, 5).recordable).toBe(false);
    expect(tournamentFrom({ score: 10 }, 5).recordable).toBe(false);
    expect(tournamentFrom({ horseshoes: 1 }, 5).recordable).toBe(false);
    expect(tournamentFrom({ stage: 'range' }, 5).recordable).toBe(false);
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

describe('tally course stats (SS-14)', () => {
  /** Finish the tournament's day with `score` and these course stats. */
  const finishWith = (t, score, stats) =>
    endDay(t, { ...startDay(t), score, finished: true }, { inputs: [[0, 1]], stats });
  const base = { landed: 0, hits: 0, bullseyes: 0, deadCenters: 0, crowdPeak: 1, paceBonus: 0 };

  it('shows accuracy, bullseyes, dead centers, crowd peak and pace bonus between DAY SCORE and CLEAN COURSE', () => {
    const stats = { landed: 20, hits: 15, bullseyes: 4, deadCenters: 1, crowdPeak: 3, paceBonus: 96 };
    const day1 = rangeOver(finishWith(createTournament(1), 140, stats), 85, true);
    expect(tallyLines(day1, FLOW.tally)).toEqual([
      'DAY SCORE 140',
      'ACCURACY 75%',
      'BULLSEYES 4',
      'DEAD CENTERS 1',
      'CROWD PEAK x3',
      'PACE BONUS 96',
      'CLEAN COURSE +1 HORSESHOE',
      'BONUS RANGE 285',
      'RANGE FINISH +200',
      'RUN SCORE 425',
    ]);
  });

  it('shows ACCURACY - when no arrow landed', () => {
    const lines = tallyLines(finishWith(createTournament(1), 0, base), FLOW.tally);
    expect(lines.slice(1, 6)).toEqual(['ACCURACY -', 'BULLSEYES 0', 'DEAD CENTERS 0', 'CROWD PEAK x1', 'PACE BONUS 0']);
  });

  it('leaves the stats lines out for a day ended without them (a dev key)', () => {
    const t = createTournament(1);
    const lines = tallyLines(endDay(t, { ...startDay(t), score: 5, finished: true }), FLOW.tally);
    expect(lines).toEqual(['DAY SCORE 5', 'CLEAN COURSE +1 HORSESHOE', 'RUN SCORE 5']);
  });
});

describe('end-screen breakdown (SS-15)', () => {
  const breakdown = (t) => endBreakdown(t, FLOW.end, FLOW.tally);
  const ride = (stats) => ({ inputs: [[0, 1]], stats });
  const base = { landed: 0, hits: 0, bullseyes: 0, deadCenters: 0, crowdPeak: 1, paceBonus: 0 };
  /** Finish the day with `score` (and these stats when given), then its range with `points`. */
  const day = (t, score, range, stats) => {
    const done = endDay(t, { ...startDay(t), score, finished: true }, stats && ride(stats));
    return endRange(done, { ...startRange(done), score: range, finished: true }, stats && ride(stats));
  };
  /** Lose the last horseshoe on the tournament's day after scoring `score`. */
  const lose = (t, score, stats) =>
    endDay(t, { ...startDay(t), score, horseshoes: 0, over: true, finished: false }, stats && ride(stats));

  it('shows a row per day with its course and range, - for a range not ridden', () => {
    const t = lose(day(createTournament(1), 140, 85), 30);
    expect(t.score).toBe(455);
    expect(breakdown(t)).toEqual({
      header: 'DAY  COURSE  RANGE',
      days: ['1       140    285', '2        30      -'],
      summary: ['CLEAN COURSES 1', 'RANGES FINISHED 1'],
    });
  });

  // Whole tournaments by the test bot: with boxes fitted to the art (SS-18) it rides further.
  it("adds up to a bot-won or bot-lost run's score", { timeout: 60_000 }, () => {
    for (const seed of [1, 2, 3, 4]) {
      const { tournament } = rideTournament(seed);
      const rows = breakdown(tournament).days;
      expect(rows).toHaveLength(tournament.days.length);
      const sum = rows
        .flatMap((r) => r.trim().split(/\s+/).slice(1))
        .filter((n) => n !== '-')
        .reduce((a, n) => a + Number(n), 0);
      expect(sum).toBe(tournament.score);
    }
  });

  it('shows seven rows for a won run', () => {
    let t = createTournament(1);
    while (t.result === null) t = day(t, 50, 20);
    expect(t.result).toBe('won');
    expect(breakdown(t).days).toHaveLength(7);
    expect(breakdown(t).summary.slice(0, 2)).toEqual(['CLEAN COURSES 7', 'RANGES FINISHED 7']);
  });

  it('totals the stats over every course and range when all of them kept stats', () => {
    const course = { landed: 30, hits: 22, bullseyes: 4, deadCenters: 1, crowdPeak: 4, paceBonus: 100 };
    const range = { landed: 10, hits: 8, bullseyes: 2, deadCenters: 1, crowdPeak: 2, paceBonus: 50 };
    const t0 = createTournament(1);
    const t1 = endDay(t0, { ...startDay(t0), score: 140, finished: true }, ride(course));
    const t2 = endRange(t1, { ...startRange(t1), score: 85, finished: true }, ride(range));
    expect(breakdown(lose(t2, 0, base)).summary).toEqual([
      'CLEAN COURSES 1',
      'RANGES FINISHED 1',
      'ACCURACY 75%',
      'BULLSEYES 6',
      'DEAD CENTERS 2',
      'CROWD PEAK x4',
      'PACE BONUS 150',
    ]);
  });

  it('shows ACCURACY - when no arrow landed', () => {
    expect(breakdown(lose(createTournament(1), 0, base)).summary[2]).toBe('ACCURACY -');
  });

  it('leaves the stats out when a ride has none (a dev key)', () => {
    const t0 = day(createTournament(1), 140, 85, base);
    const t1 = endDay(t0, { ...startDay(t0), score: 10, finished: true });
    expect(breakdown(t1).summary).toEqual(['CLEAN COURSES 2', 'RANGES FINISHED 1']);
  });
});

describe('intro hints (SS-15)', () => {
  it('has one distinct hint per day', () => {
    expect(FLOW.introHints).toHaveLength(COURSE.days);
    expect(new Set(FLOW.introHints).size).toBe(COURSE.days);
  });
});
