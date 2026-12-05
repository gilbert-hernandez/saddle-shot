// Ride every day and whole tournaments with the bot, headlessly, and print how far runs get and how
// scores spread (SS-12): npm run sim [-- --seeds 100] [--start 1] [--check]
// SS-18: --check also holds the report to the balance targets in src/config/balance.js, and exits
// with an error naming every target missed.
import { checkBalance, formatReport, simulate } from '../src/sim/sim.js';

/** @param {string} name @param {number} fallback */
function option(name, fallback) {
  const args = process.argv.slice(2);
  const i = args.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const text = args[i + 1] ?? '';
  if (!/^\d+$/.test(text) || Number(text) < (name === 'seeds' ? 1 : 0) || Number(text) > 0xffffffff) {
    console.error(
      `--${name} needs a whole number, got ${JSON.stringify(text)}\nUsage: npm run sim -- [--seeds n] [--start seed] [--check]`,
    );
    process.exit(1);
  }
  return Number(text);
}

try {
  const report = simulate({ seeds: option('seeds', 100), start: option('start', 1) });
  console.log(formatReport(report));
  if (process.argv.includes('--check')) {
    const misses = checkBalance(report);
    if (misses.length > 0) {
      console.error(`\nBalance check: ${misses.length} target(s) missed\n${misses.map((m) => `  ${m}`).join('\n')}`);
      process.exit(1);
    }
    console.log('\nBalance check: every target met');
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
