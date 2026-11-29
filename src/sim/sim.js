import { courseFor } from '../core/course.js';
import { step } from '../core/engine.js';
import { createTournament, endDay, startDay } from '../core/tournament.js';
import { autopilot } from './autopilot.js';

// The simulation (SS-12): the bot rides days and whole tournaments headlessly, so the difficulty of
// each day can be compared with numbers. `npm run sim` (scripts/sim.js) prints the report.

/** Ten minutes of ticks: far more than any course needs. A ride that runs longer is a bug. */
export const TICK_CAP = 36_000;

/**
 * What one day ridden by the bot came to.
 * @typedef {object} DayRide
 * @property {import('../core/engine.js').State} state the settled final state
 * @property {number} crashes
 * @property {number} targets targets on the course
 * @property {number} hit targets hit at least once
 */

/**
 * The bot rides `state`'s day until it is settled: finished or out of horseshoes, with every arrow
 * landed. Throws, naming the day and seed, if that takes more than TICK_CAP ticks.
 * @param {import('../core/engine.js').State} start
 * @param {import('../core/engine.js').CourseLike} [course] the run's own unless a test supplies one
 * @returns {DayRide}
 */
export function rideState(start, course = courseFor(start.day, start.seed)) {
  let state = start;
  let crashes = 0;
  for (let i = 0; i < TICK_CAP; i += 1) {
    const out = step(state, autopilot(state, course), course);
    state = out.state;
    for (const event of out.events) if (event.type === 'crashed') crashes += 1;
    if ((state.finished || (state.over && state.rider.crash === 0)) && state.arrows.length === 0) {
      const targets = course.objects.filter((o) => o.category === 'target').length;
      return { state, crashes, targets, hit: state.targetsHit.length };
    }
  }
  throw new Error(`Day ${start.day}, seed ${start.seed}: the ride didn't end within ${TICK_CAP} ticks`);
}

/**
 * The bot rides Day `day` on `seed` from a fresh start.
 * @param {number} day
 * @param {number} seed
 */
export function rideDay(day, seed) {
  return rideState(startDay({ ...createTournament(seed), day }));
}

/**
 * The bot rides a whole tournament on `seed`. Returns the final tournament and each day's ride.
 * @param {number} seed
 */
export function rideTournament(seed) {
  let tournament = createTournament(seed);
  /** @type {DayRide[]} */
  const rides = [];
  while (tournament.result === null) {
    const ride = rideState(startDay(tournament));
    rides.push(ride);
    tournament = endDay(tournament, ride.state);
  }
  return { tournament, rides };
}

/**
 * The nearest-rank percentile of integers.
 * @param {number[]} values
 * @param {number} p 0..100
 */
export function percentile(values, p) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.floor((p * sorted.length + 99) / 100);
  return sorted[Math.max(0, rank - 1)];
}

/** @param {number[]} values */
const spread = (values) => ({
  p10: percentile(values, 10),
  median: percentile(values, 50),
  p90: percentile(values, 90),
});

/**
 * @typedef {object} Report
 * @property {number} rulesVersion
 * @property {number} start first seed
 * @property {number} seeds how many seeds
 * @property {{day: number, finishPct: number, crashesTenths: number, accuracyPct: number,
 *   score: {p10: number, median: number, p90: number}}[]} days each day from a fresh start
 * @property {{endedOn: number[], wonPct: number, score: {p10: number, median: number, p90: number}}} tournaments
 *   endedOn[i]: runs lost on Day i + 1
 */

/**
 * Ride every day from a fresh start and a whole tournament for seeds start..start + seeds - 1.
 * @param {{seeds?: number, start?: number}} [options]
 * @returns {Report}
 */
export function simulate({ seeds = 100, start = 1 } = {}) {
  const list = Array.from({ length: seeds }, (_, i) => start + i);
  const first = createTournament(start);
  const days = [1, 2, 3, 4, 5, 6, 7].map((day) => {
    const rides = list.map((seed) => rideDay(day, seed));
    const finished = rides.filter((r) => r.state.finished).length;
    const crashes = rides.reduce((n, r) => n + r.crashes, 0);
    const hit = rides.reduce((n, r) => n + r.hit, 0);
    const targets = rides.reduce((n, r) => n + r.targets, 0);
    return {
      day,
      finishPct: Math.floor((finished * 100) / seeds),
      crashesTenths: Math.floor((crashes * 10) / seeds),
      accuracyPct: targets === 0 ? 0 : Math.floor((hit * 100) / targets),
      score: spread(rides.map((r) => r.state.score)),
    };
  });
  const runs = list.map((seed) => rideTournament(seed).tournament);
  const endedOn = days.map(({ day }) => runs.filter((t) => t.result === 'lost' && t.day === day).length);
  const won = runs.filter((t) => t.result === 'won').length;
  return {
    rulesVersion: first.rulesVersion,
    start,
    seeds,
    days,
    tournaments: { endedOn, wonPct: Math.floor((won * 100) / seeds), score: spread(runs.map((t) => t.score)) },
  };
}

/**
 * The report as fixed-width text.
 * @param {Report} report
 */
export function formatReport({ rulesVersion, start, seeds, days, tournaments }) {
  /** @param {number | string} value @param {number} width */
  const col = (value, width) => String(value).padStart(width);
  const tenths = (n) => `${Math.floor(n / 10)}.${n % 10}`;
  const lines = [
    `Saddle Shot sim: rules version ${rulesVersion}, seeds ${start}-${start + seeds - 1} (${seeds})`,
    '',
    'Each day from a fresh start',
    'Day  Finish  Crashes  Accuracy  Score p10  median   p90',
    ...days.map(
      (d) =>
        `${col(d.day, 3)}  ${col(`${d.finishPct}%`, 6)}  ${col(tenths(d.crashesTenths), 7)}  ${col(`${d.accuracyPct}%`, 8)}  ` +
        `${col(d.score.p10, 9)}  ${col(d.score.median, 6)}  ${col(d.score.p90, 5)}`,
    ),
    '',
    'Whole tournaments',
    `Lost on   ${tournaments.endedOn.map((_, i) => col(`Day ${i + 1}`, 6)).join('')}     Won`,
    `Runs      ${tournaments.endedOn.map((n) => col(n, 6)).join('')}  ${col(`${tournaments.wonPct}%`, 6)}`,
    `Run score p10 ${tournaments.score.p10}, median ${tournaments.score.median}, p90 ${tournaments.score.p90}`,
  ];
  return lines.join('\n');
}
