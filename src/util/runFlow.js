import { RULES } from '../config/rules.js';
import { DAYS } from '../courses/days.js';
import { accuracy } from '../core/stats.js';
import { createTournament } from '../core/tournament.js';

// How the scenes move through a run. Pure, so it is unit-tested. The tournament (SS-12) is passed
// from scene to scene in scene data: Title → CourseIntro → Course → BonusRange → Tally → CourseIntro
// for the next day, or GameOver once the run is lost (after a course) or won (after Day 7's range).

/** @typedef {import('../core/tournament.js').Tournament} Tournament */

/**
 * The tournament a scene was started with. Scene data with a `tournament` uses it. Otherwise (a scene
 * started directly, as dev tools and browser tests do) a new run on `seed` is placed at `data.day`,
 * with `data.horseshoes` and `data.score` when they are valid. `data.stage: 'range'` places it at
 * that day's Bonus Range (SS-13), with a record of the day's course finished with no score. A run
 * placed past a new Day 1 can't be replayed from the start, so it is not recordable (SS-14).
 * @param {{tournament?: Tournament, day?: number, horseshoes?: number, score?: number, stage?: string} | undefined} data
 * @param {number} seed used only when no tournament is given
 * @returns {Tournament}
 */
export function tournamentFrom(data, seed) {
  if (data?.tournament) return data.tournament;
  const t = createTournament(seed);
  const inRange = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;
  const day = inRange(data?.day, 1, DAYS.length) ? /** @type {number} */ (data?.day) : 1;
  const horseshoes = inRange(data?.horseshoes, 1, RULES.horseshoes.max)
    ? /** @type {number} */ (data?.horseshoes)
    : t.horseshoes;
  const score = inRange(data?.score, 0, Number.MAX_SAFE_INTEGER) ? /** @type {number} */ (data?.score) : 0;
  const fresh = day === 1 && horseshoes === t.horseshoes && score === 0 && data?.stage !== 'range';
  const placed = { ...t, day, horseshoes, score, recordable: fresh };
  if (data?.stage !== 'range') return placed;
  const record = { day, score: 0, finished: true, clean: false, bonus: 0, horseshoes };
  return { ...placed, stage: 'range', days: [record] };
}

/**
 * Where a run goes once a day's course has ended in the tournament: its Bonus Range, or the end screen
 * once the run is lost.
 * @param {Tournament} tournament after endDay
 * @returns {{scene: 'BonusRange' | 'GameOver', data: {tournament: Tournament}}}
 */
export function afterCourse(tournament) {
  return { scene: tournament.result === null ? 'BonusRange' : 'GameOver', data: { tournament } };
}

/**
 * Where a run goes once a day's Bonus Range has ended in the tournament (SS-13): the Tally, or the end
 * screen once Day 7's range has won the run.
 * @param {Tournament} tournament after endRange
 * @returns {{scene: 'Tally' | 'GameOver', data: {tournament: Tournament}}}
 */
export function afterRange(tournament) {
  return { scene: tournament.result === null ? 'Tally' : 'GameOver', data: { tournament } };
}

/**
 * The Tally's lines for the last day ridden: its score, its course's stats when it has them (SS-14:
 * accuracy, bullseyes, dead centers, crowd peak, pace bonus), whether it was clean (and whether that
 * gave a horseshoe), its Bonus Range's points and whether the range was finished (once ridden), and
 * the run score.
 * @param {Tournament} tournament after endDay
 * @param {typeof import('../config/flow.js').FLOW.tally} labels
 * @returns {string[]}
 */
export function tallyLines(tournament, labels) {
  const last = tournament.days[tournament.days.length - 1];
  const clean = !last.clean ? labels.crashed : last.bonus > 0 ? labels.given : labels.full;
  const lines = [`${labels.dayScore} ${last.score}`];
  if (last.stats) {
    const acc = accuracy(last.stats);
    lines.push(
      `${labels.accuracy} ${acc === null ? labels.noAccuracy : `${acc}%`}`,
      `${labels.bullseyes} ${last.stats.bullseyes}`,
      `${labels.deadCenters} ${last.stats.deadCenters}`,
      `${labels.crowdPeak} x${last.stats.crowdPeak}`,
      `${labels.paceBonus} ${last.stats.paceBonus}`,
    );
  }
  lines.push(`${labels.clean} ${clean}`);
  if (last.range) {
    const finish = last.range.finished ? `+${last.range.bonus}` : labels.rangeMissed;
    lines.push(`${labels.range} ${last.range.points}`, `${labels.rangeFinish} ${finish}`);
  }
  lines.push(`${labels.runScore} ${tournament.score}`);
  return lines;
}

export { courseOutcome } from '../core/replay.js';

/**
 * What a ride hands the tournament when it ends (SS-14): its inputs and stats, or nothing when a dev
 * tool or test helper edited its engine state, which makes the run not recordable.
 * @param {import('../core/replay.js').Inputs} inputs
 * @param {import('../core/stats.js').RideStats} stats
 * @param {boolean} edited
 * @returns {import('../core/tournament.js').Ride | undefined}
 */
export function rideHandover(inputs, stats, edited) {
  return edited ? undefined : { inputs, stats };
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
