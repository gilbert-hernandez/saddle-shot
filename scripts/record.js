// Record a gameplay video: `npm run record [-- out.webm]`. Needs `npm run dev` running.
// Writes videos/<timestamp>.webm (and .mp4 if ffmpeg is installed). The route is the SS-1 flow:
// Title, the Day 1 intro and course, a pause, ending the course (dev key T), Bonus Range and Tally.
import { execFileSync } from 'node:child_process';
import { mkdirSync, renameSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from '@playwright/test';
import { clickButton, openGame, openPause, waitForScene } from '../e2e/support.js';

const url = process.env.URL ?? 'http://localhost:5177';
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? `videos/${stamp}.webm`;
const size = { width: 960, height: 540 };

try {
  await fetch(url);
} catch {
  console.error(`No dev server at ${url}. Start it with \`npm run dev\`, then run this again.`);
  process.exit(1);
}

mkdirSync('videos/.tmp', { recursive: true });
mkdirSync(dirname(out), { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ baseURL: url, viewport: size, recordVideo: { dir: 'videos/.tmp', size } });
  const page = await context.newPage();
  const show = (ms = 1500) => page.waitForTimeout(ms);

  await openGame(page);
  await show(3000);
  await clickButton(page, 'Title', 'startButton');
  await waitForScene(page, 'CourseIntro');
  // The intro moves on by itself.
  await waitForScene(page, 'UI');
  await show(4000);
  await openPause(page);
  await show();
  await clickButton(page, 'Pause', 'resumeButton');
  await show(3000);
  await page.keyboard.press('t');
  await waitForScene(page, 'BonusRange');
  await show();
  await clickButton(page, 'BonusRange', 'nextButton');
  await waitForScene(page, 'Tally');
  await show(2500);

  const video = page.video();
  await context.close();
  renameSync(await video.path(), out);
} finally {
  await browser.close();
}
console.log(`video: ${out}`);

try {
  const mp4 = out.replace(/\.webm$/, '') + '.mp4';
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', mp4]);
  console.log(`video: ${mp4}`);
} catch {
  console.log('No .mp4: ffmpeg is missing or failed.');
}
