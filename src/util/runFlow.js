import { RULES } from '../config/rules.js';
import { DAYS } from '../courses/days.js';
import { createTournament } from '../core/tournament.js';

// How the scenes move through a run. Pure, so it is unit-tested. The tournament (SS-12) is passed
// from scene to scene in scene data: Title → CourseIntro → Course → BonusRange → Tally → CourseIntro
// for the next day, or GameOver once the run is won or lost.

/** @typedef {import('../core/tournament.js').Tournament} Tournament */

/**
 * The tournament a scene was started with. Scene data with a `tournament` uses it. Otherwise (a scene
 * started directly, as dev tools and browser tests do) a new run on `seed` is placed at `data.day`,
 * with `data.horseshoes` and `data.score` when they are valid.
 * @param {{tournament?: Tournament, day?: number, horseshoes?: number, score?: number} | undefined} data
 * @param {number} seed used only when no tournament is given
 * @returns {Tournament}
 */
export function tournamentFrom(data, seed) {
  if (data?.tournament) return data.tournament;
  const t = createTournament(seed);
  const inRange = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;
  return {
    ...t,
    day: inRange(data?.day, 1, DAYS.length) ? /** @type {number} */ (data?.day) : 1,
    horseshoes: inRange(data?.horseshoes, 1, RULES.horseshoes.max)
      ? /** @type {number} */ (data?.horseshoes)
      : t.horseshoes,
    score: inRange(data?.score, 0, Number.MAX_SAFE_INTEGER) ? /** @type {number} */ (data?.score) : 0,
  };
}

/**
 * Where a run goes once a day has ended in the tournament: the Bonus Range, or the end screen once
 * the run is won or lost.
 * @param {Tournament} tournament after endDay
 * @returns {{scene: 'BonusRange' | 'GameOver', data: {tournament: Tournament}}}
 */
export function afterCourse(tournament) {
  return { scene: tournament.result === null ? 'BonusRange' : 'GameOver', data: { tournament } };
}

/**
 * The Tally's lines for the last day ridden: its score, whether it was clean (and whether that gave a
 * horseshoe) and the run score.
 * @param {Tournament} tournament after endDay
 * @param {typeof import('../config/flow.js').FLOW.tally} labels
 * @returns {string[]}
 */
export function tallyLines(tournament, labels) {
  const last = tournament.days[tournament.days.length - 1];
  const clean = !last.clean ? labels.crashed : last.bonus > 0 ? labels.given : labels.full;
  return [`${labels.dayScore} ${last.score}`, `${labels.clean} ${clean}`, `${labels.runScore} ${tournament.score}`];
}

/**
 * How a course has ended, once it has settled: `'finished'` when the rider crossed the finish line,
 * `'out'` when the last horseshoe was lost and the crash has played out, and null while it should
 * keep running. Waits for every arrow in flight to land, so the score is final.
 * @param {{finished: boolean, over: boolean, rider: {crash: number}, arrows: readonly unknown[]}} state
 * @returns {'finished' | 'out' | null}
 */
export function courseOutcome(state) {
  if (state.arrows.length > 0) return null;
  if (state.finished) return 'finished';
  if (state.over && state.rider.crash === 0) return 'out';
  return null;
}

/**
 * The run seed: the page's `seed` query parameter in development builds, when it is an unsigned
 * 32-bit integer, or else `fallback`.
 * @param {string} search the page's query string, e.g. `?seed=123`
 * @param {boolean} dev
 * @param {number} fallback
 */
export function seedFrom(search, dev, fallback) {
  if (!dev) return fallback;
  const raw = new URLSearchParams(search).get('seed');
  if (raw === null || !/^\d+$/.test(raw)) return fallback;
  const seed = Number(raw);
  return seed <= 0xffffffff ? seed : fallback;
}
