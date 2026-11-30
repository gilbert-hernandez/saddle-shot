import { REPLAY } from '../config/records.js';
import { RULES_VERSION } from '../config/rules.js';
import { DAYS } from '../courses/days.js';
import { INPUT } from './input.js';
import { courseOutcome, inputTicks, playRide } from './replay.js';
import { accuracy, addRunTotals, createRideStats } from './stats.js';
import { createTournament, endDay, endRange, startDay, startRange } from './tournament.js';

// Run records (SS-14): what a finished, recordable run leaves behind, so a score can be checked later
// by replaying it. runRecord builds one from the final tournament; validateRecord checks its shape;
// verifyRecord replays it with the same engine and tournament rules and compares every number. It
// proves the score follows from the inputs, not who made them. Nothing here identifies the player.

/** @typedef {import('./stats.js').RideStats} RideStats */
/** @typedef {import('./replay.js').Inputs} Inputs */

/**
 * @typedef {object} RangeEntry
 * @property {number} score
 * @property {boolean} finished
 * @property {number} bonus
 * @property {number} points
 * @property {Inputs} inputs
 * @property {RideStats} stats
 */

/**
 * @typedef {object} DayEntry
 * @property {number} day
 * @property {number} score
 * @property {boolean} finished
 * @property {boolean} clean
 * @property {number} horseshoes horseshoes after the day, clean-course horseshoe included
 * @property {Inputs} inputs
 * @property {RideStats} stats
 * @property {RangeEntry} [range]
 */

/**
 * @typedef {RideStats & {days: number, accuracy: number | null}} Totals
 */

/**
 * @typedef {object} RunRecord
 * @property {string} format
 * @property {number} recordVersion
 * @property {string} gameVersion
 * @property {number} rulesVersion
 * @property {number} seed
 * @property {'won' | 'lost'} result
 * @property {number} score
 * @property {number} ticks every recorded course and range tick
 * @property {DayEntry[]} days
 * @property {Totals} totals
 */

const STAT_KEYS = /** @type {const} */ (['landed', 'hits', 'bullseyes', 'deadCenters', 'crowdPeak', 'paceBonus']);
const RECORD_KEYS = [
  'format',
  'recordVersion',
  'gameVersion',
  'rulesVersion',
  'seed',
  'result',
  'score',
  'ticks',
  'days',
  'totals',
];
const DAY_KEYS = ['day', 'score', 'finished', 'clean', 'horseshoes', 'inputs', 'stats', 'range'];
const RANGE_KEYS = ['score', 'finished', 'bonus', 'points', 'inputs', 'stats'];
const TOTAL_KEYS = ['days', ...STAT_KEYS, 'accuracy'];
/** Every input bit set: the highest valid mask. */
const MAX_MASK = Object.values(INPUT).reduce((all, bit) => all | bit, 0);

/** @param {Inputs} inputs */
const copyInputs = (inputs) => inputs.map(([mask, ticks]) => [mask, ticks]);

/**
 * The record of a finished run, or null while it goes on or when it isn't recordable.
 * @param {import('./tournament.js').Tournament} tournament
 * @param {string} gameVersion package.json's version
 * @returns {RunRecord | null}
 */
export function runRecord(tournament, gameVersion) {
  if (tournament.result === null || !tournament.recordable) return null;
  let totals = createRideStats();
  let ticks = 0;
  /** @type {DayEntry[]} */
  const days = [];
  for (const d of tournament.days) {
    if (!d.inputs || !d.stats) return null;
    totals = addRunTotals(totals, d.stats);
    ticks += inputTicks(d.inputs);
    /** @type {DayEntry} */
    const entry = {
      day: d.day,
      score: d.score,
      finished: d.finished,
      clean: d.clean,
      horseshoes: d.horseshoes,
      inputs: copyInputs(d.inputs),
      stats: { ...d.stats },
    };
    if (d.range) {
      const r = d.range;
      if (!r.inputs || !r.stats) return null;
      totals = addRunTotals(totals, r.stats);
      ticks += inputTicks(r.inputs);
      const { score, finished, bonus, points } = r;
      entry.range = { score, finished, bonus, points, inputs: copyInputs(r.inputs), stats: { ...r.stats } };
    }
    days.push(entry);
  }
  return {
    format: REPLAY.format,
    recordVersion: REPLAY.recordVersion,
    gameVersion,
    rulesVersion: tournament.rulesVersion,
    seed: tournament.seed,
    result: tournament.result,
    score: tournament.score,
    ticks,
    days,
    totals: { days: days.length, ...totals, accuracy: accuracy(totals) },
  };
}

const isObject = (/** @type {unknown} */ v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isCount = (/** @type {unknown} */ v) => Number.isSafeInteger(v) && /** @type {number} */ (v) >= 0;

/**
 * Throws `Invalid run record: …` when a record is malformed. Shape only: verifyRecord checks the
 * numbers by replaying it.
 * @param {any} record
 * @returns {asserts record is RunRecord}
 */
export function validateRecord(record) {
  /** @param {string} message @returns {never} */
  const fail = (message) => {
    throw new Error(`Invalid run record: ${message}`);
  };
  /** @param {any} value @param {string[]} keys @param {string} at */
  const onlyKeys = (value, keys, at) => {
    const extra = Object.keys(value).find((key) => !keys.includes(key));
    if (extra !== undefined) fail(`${at} has an unknown field "${extra}"`);
  };
  /** @param {any} stats @param {string} at */
  const checkStats = (stats, at) => {
    if (!isObject(stats)) fail(`${at} stats must be an object`);
    onlyKeys(stats, [...STAT_KEYS], `${at} stats`);
    for (const key of STAT_KEYS) if (!isCount(stats[key])) fail(`${at} stats.${key} must be a whole number`);
  };
  /** @param {any} inputs @param {string} at */
  const checkInputs = (inputs, at) => {
    if (!Array.isArray(inputs)) fail(`${at} inputs must be a list`);
    let total = 0;
    inputs.forEach((pair, i) => {
      if (!Array.isArray(pair) || pair.length !== 2) fail(`${at} input ${i} must be [mask, ticks]`);
      const [mask, ticks] = pair;
      if (!Number.isInteger(mask) || mask < 0 || mask > MAX_MASK) {
        fail(`${at} input ${i} has an invalid mask: ${JSON.stringify(mask)}`);
      }
      if (!Number.isSafeInteger(ticks) || ticks < 1)
        fail(`${at} input ${i} has an invalid tick count: ${JSON.stringify(ticks)}`);
      total += ticks;
    });
    if (total > REPLAY.maxRideTicks)
      fail(`${at} has ${total} ticks, more than the ${REPLAY.maxRideTicks} a ride may hold`);
  };

  if (!isObject(record)) fail('not an object');
  onlyKeys(record, RECORD_KEYS, 'the record');
  if (record.format !== REPLAY.format) fail(`format must be "${REPLAY.format}"`);
  if (record.recordVersion !== REPLAY.recordVersion) fail(`recordVersion must be ${REPLAY.recordVersion}`);
  if (typeof record.gameVersion !== 'string' || record.gameVersion === '') fail('gameVersion must be a string');
  if (!Number.isSafeInteger(record.rulesVersion) || record.rulesVersion < 1) fail('rulesVersion must be 1 or more');
  if (!isCount(record.seed) || record.seed > 0xffffffff) fail('seed must be an unsigned 32-bit integer');
  if (record.result !== 'won' && record.result !== 'lost') fail('result must be "won" or "lost"');
  if (!isCount(record.score)) fail('score must be a whole number');
  if (!isCount(record.ticks)) fail('ticks must be a whole number');
  if (!Array.isArray(record.days) || record.days.length === 0) fail('days must be a list of at least one day');
  if (record.days.length > DAYS.length) fail(`a run has at most ${DAYS.length} days`);
  record.days.forEach((/** @type {any} */ day, /** @type {number} */ i) => {
    const at = `day ${i + 1}`;
    if (!isObject(day)) fail(`${at} must be an object`);
    onlyKeys(day, DAY_KEYS, at);
    if (day.day !== i + 1) fail(`${at} must be Day ${i + 1}, in order`);
    if (!isCount(day.score) || !isCount(day.horseshoes)) fail(`${at} score and horseshoes must be whole numbers`);
    if (typeof day.finished !== 'boolean' || typeof day.clean !== 'boolean')
      fail(`${at} finished and clean must be true or false`);
    checkInputs(day.inputs, `${at} course`);
    checkStats(day.stats, `${at} course`);
    if (day.range === undefined) return;
    const range = day.range;
    if (!isObject(range)) fail(`${at} range must be an object`);
    onlyKeys(range, RANGE_KEYS, `${at} range`);
    for (const key of ['score', 'bonus', 'points'])
      if (!isCount(range[key])) fail(`${at} range ${key} must be a whole number`);
    if (typeof range.finished !== 'boolean') fail(`${at} range finished must be true or false`);
    checkInputs(range.inputs, `${at} range`);
    checkStats(range.stats, `${at} range`);
  });
  if (!isObject(record.totals)) fail('totals must be an object');
  onlyKeys(record.totals, TOTAL_KEYS, 'totals');
  for (const key of ['days', ...STAT_KEYS])
    if (!isCount(record.totals[key])) fail(`totals.${key} must be a whole number`);
  const acc = record.totals.accuracy;
  if (acc !== null && !(isCount(acc) && acc <= 100)) fail('totals.accuracy must be 0 to 100, or null');
}

/**
 * @typedef {object} Verdict
 * @property {boolean} ok every number matched
 * @property {string} [difference] the first thing that didn't, with claimed and recomputed values
 * @property {string[]} breakdown the recomputed run, one line per day and a total line
 */

/**
 * Replay a record with this build's engine and tournament rules and compare every number it claims.
 * Malformed records and records for other rules versions fail without a replay.
 * @param {unknown} record
 * @returns {Verdict}
 */
export function verifyRecord(record) {
  try {
    validateRecord(record);
  } catch (error) {
    return { ok: false, difference: /** @type {Error} */ (error).message, breakdown: [] };
  }
  if (record.rulesVersion !== RULES_VERSION) {
    const difference = `the record is for rules version ${record.rulesVersion}; this build plays ${RULES_VERSION}, so it can't verify it`;
    return { ok: false, difference, breakdown: [] };
  }
  const replayed = replayRecord(record);
  if (typeof replayed === 'string') return { ok: false, difference: replayed, breakdown: [] };
  const recomputed = runRecord(replayed, record.gameVersion);
  if (!recomputed) return { ok: false, difference: 'the replayed run did not end', breakdown: [] };
  const breakdown = breakdownOf(recomputed);
  const difference = firstDifference(record, recomputed);
  return difference ? { ok: false, difference, breakdown } : { ok: true, breakdown };
}

/**
 * Ride the record's days and ranges with its inputs. Returns the final tournament, or why it can't be
 * replayed as claimed.
 * @param {RunRecord} record
 * @returns {import('./tournament.js').Tournament | string}
 */
function replayRecord(record) {
  let t = createTournament(record.seed);
  for (const day of record.days) {
    if (t.result !== null) return `Day ${day.day}: the run was already ${t.result} on Day ${t.day}`;
    const course = playRide(startDay(t), day.inputs);
    if (courseOutcome(course.state) === null) return `Day ${day.day} course didn't end when its inputs ran out`;
    t = endDay(t, course.state, { inputs: day.inputs, stats: course.stats });
    if (!day.range) {
      if (t.result === null) return `Day ${day.day} range is missing: the run went on after Day ${day.day}'s course`;
      continue;
    }
    if (t.result !== null) return `Day ${day.day} range can't have been ridden: the run was lost on Day ${day.day}`;
    const range = playRide(startRange(t), day.range.inputs);
    if (courseOutcome(range.state) === null) return `Day ${day.day} range didn't end when its inputs ran out`;
    t = endRange(t, range.state, { inputs: day.range.inputs, stats: range.stats });
  }
  if (t.result === null) return `the run didn't end: it goes on to Day ${t.day}`;
  return t;
}

/**
 * The first claimed number that differs from the recomputed one, in a fixed order: each day's course
 * then range, then totals, ticks, the run score and the result.
 * @param {RunRecord} claimed
 * @param {RunRecord} recomputed
 * @returns {string | null}
 */
function firstDifference(claimed, recomputed) {
  /** @param {string} what @param {unknown} a @param {unknown} b */
  const differ = (what, a, b) =>
    a === b ? null : `${what}: claimed ${JSON.stringify(a)}, recomputed ${JSON.stringify(b)}`;
  for (let i = 0; i < recomputed.days.length; i += 1) {
    const mine = claimed.days[i];
    const real = recomputed.days[i];
    const at = `Day ${real.day}`;
    for (const key of /** @type {const} */ (['score', 'finished', 'clean', 'horseshoes'])) {
      const d = differ(`${at} course ${key}`, mine[key], real[key]);
      if (d) return d;
    }
    for (const key of STAT_KEYS) {
      const d = differ(`${at} course stats.${key}`, mine.stats[key], real.stats[key]);
      if (d) return d;
    }
    if (!real.range || !mine.range) continue;
    for (const key of /** @type {const} */ (['score', 'finished', 'bonus', 'points'])) {
      const d = differ(`${at} range ${key}`, mine.range[key], real.range[key]);
      if (d) return d;
    }
    for (const key of STAT_KEYS) {
      const d = differ(`${at} range stats.${key}`, mine.range.stats[key], real.range.stats[key]);
      if (d) return d;
    }
  }
  for (const key of TOTAL_KEYS) {
    const k = /** @type {keyof Totals} */ (key);
    const d = differ(`totals.${key}`, claimed.totals[k], recomputed.totals[k]);
    if (d) return d;
  }
  return (
    differ('ticks', claimed.ticks, recomputed.ticks) ??
    differ('run score', claimed.score, recomputed.score) ??
    differ('result', claimed.result, recomputed.result)
  );
}

/**
 * The recomputed run as text, one line per day and a total line.
 * @param {RunRecord} record
 * @returns {string[]}
 */
export function breakdownOf(record) {
  /** @param {RideStats} s */
  const statsText = (s) => {
    const acc = accuracy(s);
    return `accuracy ${acc === null ? '-' : `${acc}%`}, ${s.bullseyes} bullseyes, ${s.deadCenters} dead centers, crowd peak x${s.crowdPeak}, pace bonus ${s.paceBonus}`;
  };
  const lines = record.days.map((d) => {
    const course = `Day ${d.day}: course ${d.score}${d.finished ? '' : ' (lost)'}${d.clean ? ', clean' : ''} (${statsText(d.stats)})`;
    if (!d.range) return course;
    const finish = d.range.finished ? `, finish +${d.range.bonus}` : '';
    return `${course}; range ${d.range.points}${finish}`;
  });
  lines.push(
    `Run: ${record.result}, score ${record.score}, ${record.days.length} days, ${record.ticks} ticks (${statsText(record.totals)})`,
  );
  return lines;
}
