// `npm run art`: which art files are delivered, which are missing, and what is wrong with any of
// them (SS-17). Changes nothing. Exits with an error only when a delivered file has a problem.
import { artReport } from './artFolder.js';

const { byTicket, missing, problems } = artReport();

for (const [ticket, { delivered, missing: absent }] of Object.entries(byTicket)) {
  const total = delivered.length + absent.length;
  const status = absent.length === 0 ? 'complete' : `${absent.length} missing`;
  console.log(`${ticket}  ${String(delivered.length).padStart(2)}/${total}  ${status}`);
  for (const file of absent) console.log(`    missing  ${file}`);
}
const delivered = Object.values(byTicket).reduce((n, t) => n + t.delivered.length, 0);
console.log(`\n${delivered} of ${delivered + missing.length} files delivered.`);

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exitCode = 1;
} else {
  console.log('No problems with the delivered files.');
}
