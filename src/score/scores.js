import { SCORES } from '../config/records.js';
import { RULES } from '../config/rules.js';
import { loadBest, recordScore } from './arcadeScores.js';

// High scores (SS-14) through Arcade Scores v1: the only module that talks to the copied Arcade client
// (src/score/arcadeScores.js, never edited here). Bests are kept per mode, and the mode is the rules
// version (`tournament-r7` since SS-18), so scores made under different rules never meet. Each recorded run goes to
// the client, which stores it and posts it to the Arcade page when the game is framed by it. The full
// run record is too big for the protocol's `stats`, so the last one stays in the game's own key.

/**
 * Test hooks, passed through to the client: a storage in place of localStorage (null: none), a target
 * in place of window.parent (null: not framed), the clock and the entry id.
 * @typedef {{storage?: Storage | null, target?: {postMessage: Function} | null, now?: () => Date, makeId?: () => string}} Options
 */

/**
 * The score mode for a rules version.
 * @param {number} rulesVersion
 */
export function scoreMode(rulesVersion) {
  return `${SCORES.modePrefix}${rulesVersion}`;
}

/**
 * The Arcade score entry for a run record: its score, game version, the time ridden (from ticks, so a
 * replay can recompute it and pauses don't count) and its totals as whole-number stats. Accuracy is
 * left out when no arrow landed, because the Arcade server only accepts numbers.
 * @param {import('../core/record.js').RunRecord} record
 */
export function scoreEntry(record) {
  const { totals } = record;
  /** @type {Record<string, number>} */
  const stats = {};
  if (totals.accuracy !== null) stats.accuracy = totals.accuracy;
  Object.assign(stats, {
    bullseyes: totals.bullseyes,
    deadCenters: totals.deadCenters,
    crowdPeak: totals.crowdPeak,
    paceBonus: totals.paceBonus,
    days: totals.days,
    seed: record.seed,
    rulesVersion: record.rulesVersion,
  });
  return {
    game: SCORES.slug,
    mode: scoreMode(record.rulesVersion),
    score: record.score,
    gameVersion: record.gameVersion,
    timeMs: Math.floor((record.ticks * 1000) / RULES.ticksPerSecond),
    stats,
  };
}

/** Only the options the caller gave, so the client keeps its own defaults for the rest. @param {Options} options */
const clientOptions = (options) => Object.fromEntries(Object.entries(options).filter(([, v]) => v !== undefined));

/** The browser's local storage, or null where it can't be reached. */
function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * The best score for a rules version's mode, or null when there is none or it can't be read.
 * @param {number} rulesVersion
 * @param {Options} [options]
 * @returns {number | null}
 */
export function showBest(rulesVersion, options = {}) {
  try {
    return loadBest(SCORES.slug, scoreMode(rulesVersion), clientOptions(options))?.score ?? null;
  } catch {
    return null;
  }
}

/**
 * Record a recordable run's score through the client (stored, and posted when framed), and keep its
 * full record as the last one. Never throws for storage problems.
 * @param {import('../core/record.js').RunRecord} record
 * @param {Options} [options]
 * @returns {{best: number | null, isNew: boolean}}
 */
export function recordRun(record, options = {}) {
  const { best, isNew } = recordScore(scoreEntry(record), clientOptions(options));
  const storage = options.storage === undefined ? defaultStorage() : options.storage;
  try {
    storage?.setItem(SCORES.lastRecordKey, JSON.stringify(record));
  } catch {
    // Full or blocked: the score is already recorded, and the record is only for the dev download.
  }
  return { best: best?.score ?? null, isNew };
}

/**
 * The file name the dev download saves a record as.
 * @param {Pick<import('../core/record.js').RunRecord, 'seed' | 'score'>} record
 */
export function recordFileName(record) {
  return `${SCORES.slug}-${record.seed}-${record.score}.json`;
}

/**
 * The best line for the end screen: NEW BEST when the run set one, else BEST and the best, or null
 * when no best can be read.
 * @param {{best: number | null, isNew: boolean}} result
 * @param {{best: string, newBest: string}} labels
 * @returns {string | null}
 */
export function bestLine({ best, isNew }, labels) {
  if (isNew) return labels.newBest;
  return best === null ? null : `${labels.best} ${best}`;
}

/**
 * The last recordable run's record, or null when there is none or it can't be read.
 * @param {Options} [options]
 * @returns {import('../core/record.js').RunRecord | null}
 */
export function readLastRecord(options = {}) {
  const storage = options.storage === undefined ? defaultStorage() : options.storage;
  try {
    const text = storage?.getItem(SCORES.lastRecordKey);
    const record = text ? JSON.parse(text) : null;
    return record && typeof record === 'object' ? record : null;
  } catch {
    return null;
  }
}
