import { RULES, RULES_VERSION } from '../config/rules.js';
import { DAYS } from '../courses/days.js';
import { createState } from './engine.js';

// The tournament (SS-12): one run of Day 1 to Day 7 on one run seed. Plain JSON data, like the engine
// state. The engine still rides one day at a time; the tournament carries the horseshoes and the run
// score from day to day and decides when the run is won or lost. Each day starts at Trot with a full
// quiver, an empty crowd meter and a day score of 0, so a penalty can never take earlier days' points.

/**
 * One day ridden.
 * @typedef {object} DayRecord
 * @property {number} day 1..7
 * @property {number} score the day's score
 * @property {boolean} finished true if the rider crossed the finish line (false: last horseshoe lost)
 * @property {boolean} clean finished with no crash that day
 * @property {number} bonus horseshoes the clean course gave: 1, or 0 when it wasn't clean or the run held the most
 * @property {number} horseshoes the run's horseshoes after the day, clean-course horseshoe included
 */

/**
 * @typedef {object} Tournament
 * @property {number} rulesVersion the rules the run was created with
 * @property {number} seed the run seed: every day's course and random draws come from it
 * @property {number} day the day to ride next (the last day ridden once the run is over)
 * @property {number} horseshoes horseshoes to start the next day with
 * @property {number} score the run score: the sum of the days ridden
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
    horseshoes: RULES.horseshoes.start,
    score: 0,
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
  if (tournament.result !== null) throw new Error(`The tournament is over (${tournament.result})`);
  return createState(tournament.seed, tournament.day, { horseshoes: tournament.horseshoes });
}

/**
 * End the day with its final engine state, which must be settled: finished or out of horseshoes,
 * with no arrows in flight. Returns a new tournament; the one given is unchanged.
 * @param {Tournament} tournament
 * @param {Pick<import('./engine.js').State, 'day' | 'score' | 'horseshoes' | 'finished' | 'over' | 'arrows'>} state
 * @returns {Tournament}
 */
export function endDay(tournament, state) {
  if (tournament.result !== null) throw new Error(`The tournament is over (${tournament.result})`);
  if (state.day !== tournament.day) throw new Error(`Expected a Day ${tournament.day} state, got Day ${state.day}`);
  if (!(state.finished || state.over) || state.arrows.length > 0) throw new Error('The day has not ended yet');
  const finished = state.finished && !state.over;
  // The engine only ever takes horseshoes away, so a day is clean when none were lost.
  const clean = finished && state.horseshoes === tournament.horseshoes;
  const horseshoes = clean ? Math.min(RULES.horseshoes.max, state.horseshoes + 1) : state.horseshoes;
  const bonus = horseshoes - state.horseshoes;
  const score = tournament.score + state.score;
  const days = [...tournament.days, { day: tournament.day, score: state.score, finished, clean, bonus, horseshoes }];
  /** @type {Tournament['result']} */
  let result = null;
  if (!finished) result = 'lost';
  else if (tournament.day === DAYS.length) result = 'won';
  const day = result === null ? tournament.day + 1 : tournament.day;
  return { ...tournament, day, horseshoes, score, days, result };
}

/**
 * The run score while a day is being ridden: the earlier days plus the day so far.
 * @param {Tournament} tournament
 * @param {{score: number}} state
 */
export function runScore(tournament, state) {
  return tournament.score + state.score;
}
