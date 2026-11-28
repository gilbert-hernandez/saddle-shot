// Print a day's course as ASCII and check it: npm run course -- <day> <seed>
// Top line first, as on screen; the rider starts at the bottom. Each segment's id is shown on its top line.
import { buildCourse, courseGrid, courseToAscii } from '../src/core/course.js';
import { validateGrid } from '../src/core/courseCheck.js';

const [dayArg, seedArg] = process.argv.slice(2);
const toInt = (text) => (/^\d+$/.test(text ?? '') ? Number(text) : NaN);

let course;
try {
  course = buildCourse(toInt(dayArg), toInt(seedArg));
} catch (error) {
  console.error(`${error.message}\nUsage: npm run course -- <day 1-7> <seed>`);
  process.exit(1);
}

const ascii = courseToAscii(course);
const labels = new Map();
for (const [i, { id, start }] of course.segments.entries()) {
  const end = (course.segments[i + 1]?.start ?? course.length) - 1;
  labels.set(course.length - 1 - end, `  ${id} (rows ${start}-${end})`);
}
console.log(`Day ${course.day}, seed ${course.seed}: ${course.segments.length} segments, ${course.length} rows\n`);
ascii.forEach((line, i) => console.log(`${line}${labels.get(i) ?? ''}`));

const problems = validateGrid(courseGrid(course));
if (problems.length > 0) {
  console.error(`\n${problems.join('\n')}`);
  process.exit(1);
}
console.log('\nvalid');
