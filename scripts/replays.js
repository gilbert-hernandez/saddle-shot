// Run records (SS-14).
//   npm run replays                    check the stored records in replays/ (the rules-version guard)
//   npm run replays -- <file>          verify one run record (from the game's dev download) and print it
//   npm run replays -- --generate      rebuild the stored records with the bot, after a RULES_VERSION bump
import { readFileSync, writeFileSync } from 'node:fs';
import { RULES_VERSION } from '../src/config/rules.js';
import { breakdownOf, runRecord, validateRecord, verifyRecord } from '../src/core/record.js';
import { rideTournament } from '../src/sim/sim.js';
import { REPLAYS_DIR, bumpMessage, checkStored, readStored } from './replayCheck.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const args = process.argv.slice(2);

/** Verify one record file and print its breakdown. @param {string} file */
function verifyFile(file) {
  let record;
  try {
    record = JSON.parse(readFileSync(file, 'utf8'));
    // A stored file from replays/ wraps its record with the rules version it was made with.
    if (record && typeof record === 'object' && 'record' in record && 'rulesVersion' in record) record = record.record;
    validateRecord(record);
  } catch (error) {
    console.error(`${file}: ${error instanceof Error ? error.message : error}`);
    return 1;
  }
  const verdict = verifyRecord(record);
  console.log(`${file}: seed ${record.seed}, rules version ${record.rulesVersion}, game ${record.gameVersion}`);
  for (const line of verdict.breakdown) console.log(`  ${line}`);
  if (verdict.ok) {
    console.log('Verified: every score, stat and the result match.');
    return 0;
  }
  console.error(`Not verified: ${verdict.difference}`);
  return 1;
}

/** The bot's recorded run on `seed`. @param {number} seed */
const botRun = (seed) => rideTournament(seed, { record: true }).tournament;

/** Rebuild replays/: the first run lost on Day 2 or later, and the furthest run over seeds 1-500. */
function generate() {
  let lost = null;
  let best = null;
  let reachBest = 0;
  for (let seed = 1; seed <= 500; seed += 1) {
    const t = botRun(seed);
    const reach = t.days.length + (t.result === 'won' ? 1 : 0);
    if (!lost && t.result === 'lost' && t.days.length >= 2) lost = t;
    if (reach > reachBest) [best, reachBest] = [t, reach];
    if (best?.result === 'won' && lost) break;
  }
  if (!lost || !best) throw new Error('The bot made no run lost on Day 2 or later in seeds 1-500');
  for (const [name, t] of [
    ['lost.json', lost],
    ['best.json', best],
  ]) {
    const record = runRecord(t, pkg.version);
    if (!record) throw new Error(`${name}: the bot's run isn't recordable`);
    writeFileSync(new URL(name, REPLAYS_DIR), `${JSON.stringify({ rulesVersion: RULES_VERSION, record })}\n`);
    console.log(
      `${name}: seed ${record.seed}, ${record.result} after ${record.days.length} days, score ${record.score}`,
    );
    for (const line of breakdownOf(record)) console.log(`  ${line}`);
  }
  return 0;
}

/** The guard: every stored record made with this rules version still verifies. */
function check() {
  const { checked, skipped, changed } = checkStored(readStored());
  if (changed.length > 0) {
    console.error(bumpMessage(changed));
    return 1;
  }
  for (const name of checked) console.log(`${name}: verified under rules version ${RULES_VERSION}`);
  for (const line of skipped) console.log(`${line}: skipped; run npm run replays -- --generate to remake it`);
  if (checked.length === 0) {
    console.error('No stored record for this rules version. Run npm run replays -- --generate.');
    return 1;
  }
  return 0;
}

try {
  const file = args.find((a) => !a.startsWith('--'));
  process.exitCode = args.includes('--generate') ? generate() : file ? verifyFile(file) : check();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
