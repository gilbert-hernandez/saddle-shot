import { RULES, RULES_VERSION } from '../config/rules.js';
import { DAYS } from '../courses/days.js';
import { createState } from './engine.js';

// The tournament (SS-12): one run of Day 1 to Day 7 on one run seed. Plain JSON data, like the engine
// state. The engine still rides one day at a time; the tournament carries the horseshoes and the run
// score from day to day and decides when the run is won or lost. Each day starts at Trot with a full
// quiver, an empty crowd meter and a day score of 0, so a penalty can never take earlier days' points.
// SS-13: each finished course is followed by that day's Bonus Range (stage 'range'); its points join
// the run score, kept apart on the day record. A range never changes horseshoes or loses the run, and
// Day 7 is won when its range ends.
// SS-14: each course and range is ended with the inputs it was played with and its stats, kept on its
// record so the run can be replayed and verified. A ride ended without them (a dev key, an edited
// state) makes the run not recordable for good.

/**
 * What a scene hands over when a ride ends: the inputs it was played with and the stats it counted.
 * @typedef {object} Ride
 * @property {import('./replay.js').Inputs} inputs
 * @property {import('./stats.js').RideStats} stats
 */

/**
 * A day's Bonus Range, once ridden.
 * @typedef {object} RangeRecord
 * @property {number} score the range's hits
 * @property {boolean} finished crossed its finish line in time
 * @property {boolean} timeUp its clock ran out (false when it finished or ended on a crash)
 * @property {number} bonus the finishing bonus: RULES.range.finishBonus when finished, else 0
 * @property {number} points score + bonus, what the range added to the run score
 * @property {import('./replay.js').Inputs} [inputs] the inputs it was played with (SS-14)
 * @property {import('./stats.js').RideStats} [stats] its stats (SS-14)
 */

/**
 * One day ridden.
 * @typedef {object} DayRecord
 * @property {number} day 1..7
 * @property {number} score the day's score
 * @property {boolean} finished true if the rider crossed the finish line (false: last horseshoe lost)
 * @property {boolean} clean finished with no crash that day
 * @property {number} bonus horseshoes the clean course gave: 1, or 0 when it wasn't clean or the run held the most
 * @property {number} horseshoes the run's horseshoes after the day, clean-course horseshoe included
 * @property {import('./replay.js').Inputs} [inputs] the course's inputs (SS-14)
 * @property {import('./stats.js').RideStats} [stats] the course's stats (SS-14)
 * @property {RangeRecord} [range] the day's Bonus Range, once ridden (SS-13)
 */

/**
 * @typedef {object} Tournament
 * @property {number} rulesVersion the rules the run was created with
 * @property {number} seed the run seed: every day's course and random draws come from it
 * @property {number} day the day to ride next (the last day ridden once the run is over)
 * @property {'course' | 'range'} stage what of that day comes next: its course, or its Bonus Range
 * @property {number} horseshoes horseshoes to start the next day with
 * @property {number} score the run score: the days ridden plus their Bonus Ranges' points
 * @property {boolean} recordable every ride so far was ended with its inputs, from a new run (SS-14)
 * @property {DayRecord[]} days the days ridden, in order
 * @property {'won' | 'lost' | null} result null while the run goes on
 */

/**
 * A new run on `seed`, at Day 1 with the starting horseshoes.
 * @param {number} seed unsigned 32-bit integer
 * @returns {Tournament}
 */
export function createTournament(seed) {
  createState(seed); // checks the seed
  return {
    rulesVersion: RULES_VERSION,
    seed,
    day: 1,
    stage: /** @type {'course'} */ ('course'),
    horseshoes: RULES.horseshoes.start,
    score: 0,
    recordable: true,
    days: [],
    result: null,
  };
}

/**
 * The engine state for the tournament's next day.
 * @param {Tournament} tournament
 * @returns {import('./engine.js').State}
 */
export function startDay(tournament) {
  checkStage(tournament, 'course');
  return createState(tournament.seed, tournament.day, { horseshoes: tournament.horseshoes });
}

/**
 * Throws unless the tournament goes on and its next step is `stage`.
 * @param {Tournament} tournament
 * @param {'course' | 'range'} stage
 */
function checkStage(tournament, stage) {
  if (tournament.result !== null) throw new Error(`The tournament is over (${tournament.result})`);
  if (tournament.stage !== stage)
    throw new Error(`Day ${tournament.day} is at its ${tournament.stage}, not its ${stage}`);
}

/**
 * Throws unless `state` is a settled run of the tournament's day: finished or over, no arrows in flight.
 * @param {Tournament} tournament
 * @param {Pick<import('./engine.js').State, 'day' | 'finished' | 'over' | 'arrows'>} state
 */
function checkSettled(tournament, state) {
  if (state.day !== tournament.day) throw new Error(`Expected a Day ${tournament.day} state, got Day ${state.day}`);
  if (!(state.finished || state.over) || state.arrows.length > 0) throw new Error('The day has not ended yet');
}

/**
 * End the day's course with its final engine state, which must be settled: finished or out of
 * horseshoes, with no arrows in flight. A finished course moves on to the day's Bonus Range (Day 7
 * too); a lost one ends the run. Returns a new tournament; the one given is unchanged.
 * @param {Tournament} tournament
 * @param {Pick<import('./engine.js').State, 'day' | 'score' | 'horseshoes' | 'finished' | 'over' | 'arrows' | 'range'>} state
 * @param {Ride} [ride] the course's inputs and stats; without them the run is no longer recordable
 * @returns {Tournament}
 */
export function endDay(tournament, state, ride) {
  checkStage(tournament, 'course');
  if (state.range) throw new Error('Expected a course state, got a range');
  checkSettled(tournament, state);
  const finished = state.finished && !state.over;
  // The engine only ever takes horseshoes away, so a day is clean when none were lost.
  const clean = finished && state.horseshoes === tournament.horseshoes;
  const horseshoes = clean ? Math.min(RULES.horseshoes.max, state.horseshoes + 1) : state.horseshoes;
  const bonus = horseshoes - state.horseshoes;
  const score = tournament.score + state.score;
  /** @type {DayRecord} */
  const record = { day: tournament.day, score: state.score, finished, clean, bonus, horseshoes, ...rideFields(ride) };
  const days = [...tournament.days, record];
  const recordable = tournament.recordable && ride !== undefined;
  if (!finished) return { ...tournament, horseshoes, score, recordable, days, result: 'lost' };
  return { ...tournament, stage: 'range', horseshoes, score, recordable, days };
}

/**
 * The engine state for the day's Bonus Range (SS-13), with the horseshoes the run holds.
 * @param {Tournament} tournament
 * @returns {import('./engine.js').State}
 */
export function startRange(tournament) {
  checkStage(tournament, 'range');
  return createState(tournament.seed, tournament.day, { horseshoes: tournament.horseshoes, range: true });
}

/**
 * End the day's Bonus Range with its final engine state, which must be settled: finished, or over on
 * a crash or the clock, with no arrows in flight. Its points (score plus any finishing bonus) join the
 * run score and the day's record; then the next day's course, or after Day 7 the win. Returns a new
 * tournament; the one given is unchanged.
 * @param {Tournament} tournament
 * @param {Pick<import('./engine.js').State, 'day' | 'score' | 'horseshoes' | 'finished' | 'over' | 'arrows' | 'range' | 'timeUp'>} state
 * @param {Ride} [ride] the range's inputs and stats; without them the run is no longer recordable
 * @returns {Tournament}
 */
export function endRange(tournament, state, ride) {
  checkStage(tournament, 'range');
  if (!state.range) throw new Error('Expected a range state, got a course');
  checkSettled(tournament, state);
  if (state.horseshoes !== tournament.horseshoes) {
    throw new Error(`A range can't change horseshoes: ${tournament.horseshoes} became ${state.horseshoes}`);
  }
  const last = tournament.days[tournament.days.length - 1];
  if (last?.day !== tournament.day) throw new Error(`Day ${tournament.day} has no course record`);
  const finished = state.finished && !state.over;
  const bonus = finished ? RULES.range.finishBonus : 0;
  const points = state.score + bonus;
  /** @type {RangeRecord} */
  const range = { score: state.score, finished, timeUp: state.timeUp === true, bonus, points, ...rideFields(ride) };
  const days = [...tournament.days.slice(0, -1), { ...last, range }];
  const score = tournament.score + points;
  const recordable = tournament.recordable && ride !== undefined;
  if (tournament.day === DAYS.length) return { ...tournament, score, recordable, days, result: 'won' };
  return { ...tournament, day: tournament.day + 1, stage: 'course', score, recordable, days };
}

/**
 * A ride's inputs and stats as record fields, copied so later changes to the scene's log can't reach
 * the tournament; none when there is no ride.
 * @param {Ride | undefined} ride
 */
function rideFields(ride) {
  if (!ride) return {};
  return { inputs: ride.inputs.map(([mask, ticks]) => [mask, ticks]), stats: { ...ride.stats } };
}

/**
 * The run score while a course or range is being ridden: everything before it plus its score so far.
 * @param {Tournament} tournament
 * @param {{score: number}} state
 */
export function runScore(tournament, state) {
  return tournament.score + state.score;
}
