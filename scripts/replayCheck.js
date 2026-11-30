// The stored-record guard (SS-14), shared by `npm run replays` and tests/replays.test.js. Each file in
// replays/ holds a run record the bot made and the rules version it was made with. Under the same rules
// version it must still verify; if it doesn't, a change moved scores without raising RULES_VERSION.
import { readFileSync, readdirSync } from 'node:fs';
import { RULES_VERSION } from '../src/config/rules.js';
import { verifyRecord } from '../src/core/record.js';

export const REPLAYS_DIR = new URL('../replays/', import.meta.url);

/**
 * @typedef {object} Stored
 * @property {string} name file name in replays/
 * @property {number} rulesVersion the rules version it was made with
 * @property {import('../src/core/record.js').RunRecord} record
 */

/** The stored records, by file name. @returns {Stored[]} */
export function readStored(dir = REPLAYS_DIR) {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => ({ name, ...JSON.parse(readFileSync(new URL(name, dir), 'utf8')) }));
}

/**
 * Verify every stored record made with this build's rules version.
 * @param {Stored[]} stored
 * @returns {{checked: string[], skipped: string[], changed: string[]}} changed: `<file> <first difference>`
 */
export function checkStored(stored) {
  const checked = [];
  const skipped = [];
  const changed = [];
  for (const { name, rulesVersion, record } of stored) {
    if (rulesVersion !== RULES_VERSION) {
      skipped.push(`${name} (rules version ${rulesVersion})`);
      continue;
    }
    const verdict = verifyRecord(record);
    if (verdict.ok) checked.push(name);
    else changed.push(`${name}: ${verdict.difference}`);
  }
  return { checked, skipped, changed };
}

/** What to print when stored results changed under the same rules version. @param {string[]} changed */
export function bumpMessage(changed) {
  return [
    `Stored results changed, but RULES_VERSION is still ${RULES_VERSION}:`,
    ...changed.map((line) => `  ${line}`),
    'Raise RULES_VERSION in src/config/rules.js, then run npm run replays -- --generate. Nothing was written.',
  ].join('\n');
}
