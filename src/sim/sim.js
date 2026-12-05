import { BALANCE } from '../config/balance.js';
import { RULES } from '../config/rules.js';
import { rideFor, step } from '../core/engine.js';
import { createInputLog, recordInput } from '../core/replay.js';
import { addRideEvents, createRideStats } from '../core/stats.js';
import { createTournament, endDay, endRange, startDay, startRange } from '../core/tournament.js';
import { autopilot } from './autopilot.js';

// The simulation (SS-12): the bot rides days and whole tournaments headlessly, so the difficulty of
// each day can be compared with numbers. `npm run sim` (scripts/sim.js) prints the report.
// SS-13: the bot rides each day's Bonus Range too, at Canter so it can beat the clock.
// SS-14: asked to, it records each ride's inputs and stats, so its tournaments are recordable runs.
// SS-18: the sim rides the balancing bot (`skill: 'player'`), each day at its reference pace from
// src/config/balance.js, and reports each day's median time. Tests and `npm run record` keep the
// test bot, which these functions still ride by default.

/** @typedef {import('../core/rider.js').Pace} Pace */
/** @typedef {{skill?: 'test' | 'player', pace?: Pace}} RideOptions which bot, and the course pace (Trot by default) */

/** The pace the bot rides Bonus Ranges at. @type {import('../core/rider.js').Pace} */
export const RANGE_PACE = 'canter';

/** Ten minutes of ticks: far more than any course needs. A ride that runs longer is a bug. */
export const TICK_CAP = 36_000;

/**
 * What one day (or one Bonus Range) ridden by the bot came to.
 * @typedef {object} DayRide
 * @property {import('../core/engine.js').State} state the settled final state
 * @property {number} crashes
 * @property {number} targets targets on the course
 * @property {number} hit targets hit at least once
 * @property {import('../core/tournament.js').Ride} [ride] its inputs and stats, when asked to record them
 */

/**
 * The bot rides `state`'s day (or range) until it is settled: finished or over, with every arrow
 * landed. Throws, naming the day, whether it was a range, and the seed, if that takes more than
 * TICK_CAP ticks. A range is ridden at RANGE_PACE.
 * @param {import('../core/engine.js').State} start
 * @param {import('../core/engine.js').CourseLike} [course] the run's own unless a test supplies one
 * @param {{record?: boolean} & RideOptions} [options] record: keep the ride's inputs and stats (SS-14)
 * @returns {DayRide}
 */
export function rideState(start, course = rideFor(start), { record = false, skill = 'test', pace = 'trot' } = {}) {
  const memory = {};
  const options =
    skill === 'player'
      ? { skill, memory, pace: start.range ? RANGE_PACE : pace }
      : start.range
        ? { pace: RANGE_PACE }
        : pace === 'trot'
          ? {}
          : { pace };
  let state = start;
  let crashes = 0;
  const inputs = createInputLog();
  let stats = createRideStats();
  for (let i = 0; i < TICK_CAP; i += 1) {
    const mask = autopilot(state, course, options);
    const out = step(state, mask, course);
    state = out.state;
    if (record) {
      recordInput(inputs, mask);
      stats = addRideEvents(stats, out.events);
    }
    for (const event of out.events) if (event.type === 'crashed') crashes += 1;
    if ((state.finished || (state.over && state.rider.crash === 0)) && state.arrows.length === 0) {
      const targets = course.objects.filter((o) => o.category === 'target').length;
      const ride = record ? { ride: { inputs, stats } } : {};
      return { state, crashes, targets, hit: state.targetsHit.length, ...ride };
    }
  }
  const what = start.range ? `Day ${start.day} range` : `Day ${start.day}`;
  throw new Error(`${what}, seed ${start.seed}: the ride didn't end within ${TICK_CAP} ticks`);
}

/**
 * The bot rides Day `day` on `seed` from a fresh start.
 * @param {number} day
 * @param {number} seed
 * @param {RideOptions} [options]
 */
export function rideDay(day, seed, options = {}) {
  const start = startDay({ ...createTournament(seed), day });
  return rideState(start, rideFor(start), options);
}

/**
 * The bot rides Day `day`'s Bonus Range on `seed` from a fresh start (SS-13).
 * @param {number} day
 * @param {number} seed
 * @param {{skill?: 'test' | 'player'}} [options]
 */
export function rideRange(day, seed, { skill = 'test' } = {}) {
  const start = startRange({ ...createTournament(seed), day, stage: 'range' });
  return rideState(start, rideFor(start), { skill });
}

/**
 * The bot rides a whole tournament on `seed`, each finished day's Bonus Range included. Returns the
 * final tournament, each day's course ride and each range ride. With `record`, every ride is ended
 * with its inputs and stats, so the tournament stays recordable (SS-14).
 * @param {number} seed
 * @param {{record?: boolean, skill?: 'test' | 'player', paces?: Pace[]}} [options] the bot (the test
 *   bot by default) and each day's course pace (Trot every day by default)
 */
export function rideTournament(seed, { record = false, skill = 'test', paces = [] } = {}) {
  let tournament = createTournament(seed);
  /** @type {DayRide[]} */
  const rides = [];
  /** @type {DayRide[]} */
  const ranges = [];
  while (tournament.result === null) {
    if (tournament.stage === 'course') {
      const start = startDay(tournament);
      const ride = rideState(start, rideFor(start), { record, skill, pace: paces[start.day - 1] ?? 'trot' });
      rides.push(ride);
      tournament = endDay(tournament, ride.state, ride.ride);
    } else {
      const start = startRange(tournament);
      const ride = rideState(start, rideFor(start), { record, skill });
      ranges.push(ride);
      tournament = endRange(tournament, ride.state, ride.ride);
    }
  }
  return { tournament, rides, ranges };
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
 * @property {{day: number, pace: Pace, finishPct: number, seconds: number | null, crashesTenths: number,
 *   accuracyPct: number, score: {p10: number, median: number, p90: number}}[]} days each day from a fresh
 *   start, at its reference pace; seconds: the median whole seconds of the rides that finished
 * @property {{day: number, finishPct: number, crashPct: number, accuracyPct: number,
 *   points: {p10: number, median: number, p90: number}, finishedMedian: number | null}[]} ranges each
 *   day's Bonus Range from a fresh start: finished in time, ended on a crash, accuracy, points (score
 *   plus any finishing bonus), and the median points of the ranges that finished
 * @property {{endedOn: number[], wonPct: number, score: {p10: number, median: number, p90: number}}} tournaments
 *   endedOn[i]: runs lost on Day i + 1
 */

/**
 * Accuracy of rides as a whole percent: targets hit out of targets on their courses.
 * @param {DayRide[]} rides
 */
function accuracyPct(rides) {
  const hit = rides.reduce((n, r) => n + r.hit, 0);
  const targets = rides.reduce((n, r) => n + r.targets, 0);
  return targets === 0 ? 0 : Math.floor((hit * 100) / targets);
}

/**
 * The median of integers, or null when there are none.
 * @param {number[]} values
 */
const medianOrNull = (values) => (values.length === 0 ? null : percentile(values, 50));

/**
 * The balancing bot rides every day (at its reference pace) and every day's Bonus Range from a fresh
 * start, and a whole tournament, for seeds start..start + seeds - 1.
 * @param {{seeds?: number, start?: number, paces?: Pace[]}} [options]
 * @returns {Report}
 */
export function simulate({ seeds = 100, start = 1, paces = BALANCE.referencePace } = {}) {
  const list = Array.from({ length: seeds }, (_, i) => start + i);
  const first = createTournament(start);
  const skill = /** @type {const} */ ('player');
  const days = [1, 2, 3, 4, 5, 6, 7].map((day) => {
    const pace = paces[day - 1];
    const rides = list.map((seed) => rideDay(day, seed, { skill, pace }));
    const done = rides.filter((r) => r.state.finished);
    const finished = done.length;
    const crashes = rides.reduce((n, r) => n + r.crashes, 0);
    return {
      day,
      pace,
      finishPct: Math.floor((finished * 100) / seeds),
      seconds: medianOrNull(done.map((r) => Math.floor(r.state.tick / RULES.ticksPerSecond))),
      crashesTenths: Math.floor((crashes * 10) / seeds),
      accuracyPct: accuracyPct(rides),
      score: spread(rides.map((r) => r.state.score)),
    };
  });
  const ranges = days.map(({ day }) => {
    const rides = list.map((seed) => rideRange(day, seed, { skill }));
    const finished = rides.filter((r) => r.state.finished).length;
    const crashed = rides.filter((r) => r.crashes > 0).length;
    const points = (/** @type {DayRide} */ r) => r.state.score + (r.state.finished ? RULES.range.finishBonus : 0);
    return {
      day,
      finishPct: Math.floor((finished * 100) / seeds),
      crashPct: Math.floor((crashed * 100) / seeds),
      accuracyPct: accuracyPct(rides),
      points: spread(rides.map(points)),
      finishedMedian: medianOrNull(rides.filter((r) => r.state.finished).map(points)),
    };
  });
  const runs = list.map((seed) => rideTournament(seed, { skill, paces }).tournament);
  const endedOn = days.map(({ day }) => runs.filter((t) => t.result === 'lost' && t.day === day).length);
  const won = runs.filter((t) => t.result === 'won').length;
  return {
    rulesVersion: first.rulesVersion,
    start,
    seeds,
    days,
    ranges,
    tournaments: { endedOn, wonPct: Math.floor((won * 100) / seeds), score: spread(runs.map((t) => t.score)) },
  };
}

/**
 * The report as fixed-width text.
 * @param {Report} report
 */
export function formatReport({ rulesVersion, start, seeds, days, ranges, tournaments }) {
  /** @param {number | string} value @param {number} width */
  const col = (value, width) => String(value).padStart(width);
  const tenths = (n) => `${Math.floor(n / 10)}.${n % 10}`;
  const lines = [
    `Saddle Shot sim: rules version ${rulesVersion}, seeds ${start}-${start + seeds - 1} (${seeds})`,
    '',
    'Each day from a fresh start, at its reference pace (balancing bot)',
    'Day  Pace    Finish  Time  Crashes  Accuracy  Score p10  median   p90',
    ...days.map(
      (d) =>
        `${col(d.day, 3)}  ${d.pace.padEnd(6)}  ${col(`${d.finishPct}%`, 6)}  ${col(d.seconds === null ? '-' : `${d.seconds}s`, 4)}  ` +
        `${col(tenths(d.crashesTenths), 7)}  ${col(`${d.accuracyPct}%`, 8)}  ` +
        `${col(d.score.p10, 9)}  ${col(d.score.median, 6)}  ${col(d.score.p90, 5)}`,
    ),
    '',
    'Each Bonus Range from a fresh start, at Canter',
    'Day  Finish  Crashed  Accuracy  Points p10  median   p90',
    ...ranges.map(
      (r) =>
        `${col(r.day, 3)}  ${col(`${r.finishPct}%`, 6)}  ${col(`${r.crashPct}%`, 7)}  ${col(`${r.accuracyPct}%`, 8)}  ` +
        `${col(r.points.p10, 10)}  ${col(r.points.median, 6)}  ${col(r.points.p90, 5)}`,
    ),
    '',
    'Whole tournaments (Bonus Ranges included)',
    `Lost on   ${tournaments.endedOn.map((_, i) => col(`Day ${i + 1}`, 6)).join('')}     Won`,
    `Runs      ${tournaments.endedOn.map((n) => col(n, 6)).join('')}  ${col(`${tournaments.wonPct}%`, 6)}`,
    `Run score p10 ${tournaments.score.p10}, median ${tournaments.score.median}, p90 ${tournaments.score.p90}`,
  ];
  return lines.join('\n');
}

/**
 * The balance targets a report misses (SS-18), each naming the value and the target; none when it
 * meets them all. Days with no finished ride have no time to check; their finish rate still counts.
 * @param {Report} report
 * @param {typeof BALANCE.targets} [targets]
 * @returns {string[]}
 */
export function checkBalance({ days, ranges }, targets = BALANCE.targets) {
  const misses = [];
  const [day1, day7] = [days[0], days[days.length - 1]];
  /** @param {string} what @param {number | null} value @param {{min: number, max: number}} range @param {string} unit */
  const within = (what, value, { min, max }, unit) => {
    if (value === null) misses.push(`${what}: no finished ride (target ${min}${unit} to ${max}${unit})`);
    else if (value < min || value > max) misses.push(`${what} ${value}${unit} (target ${min}${unit} to ${max}${unit})`);
  };
  within('Day 1 time', day1.seconds, targets.day1Seconds, 's');
  within('Day 7 time', day7.seconds, targets.day7Seconds, 's');
  if (day1.finishPct < targets.day1FinishPct) {
    misses.push(`Day 1 finish ${day1.finishPct}% (target at least ${targets.day1FinishPct}%)`);
  }
  within('Day 7 finish', day7.finishPct, targets.day7FinishPct, '%');
  for (let i = 1; i < days.length; i += 1) {
    const [before, d] = [days[i - 1], days[i]];
    if (before.seconds !== null && d.seconds !== null && d.seconds < before.seconds) {
      misses.push(
        `Day ${d.day} time ${d.seconds}s falls below Day ${before.day}'s ${before.seconds}s (target never falling)`,
      );
    }
    if (d.finishPct > before.finishPct) {
      misses.push(
        `Day ${d.day} finish ${d.finishPct}% rises above Day ${before.day}'s ${before.finishPct}% (target never rising)`,
      );
    }
  }
  const { num, den } = targets.rangeShare;
  for (const r of ranges) {
    const course = days.find((d) => d.day === r.day)?.score.median ?? 0;
    const most = Math.floor((course * num) / den);
    if (r.finishedMedian !== null && r.finishedMedian > most) {
      misses.push(
        `Day ${r.day} range points ${r.finishedMedian} (target at most ${most}: ${num}/${den} of the course median ${course})`,
      );
    }
  }
  return misses;
}
