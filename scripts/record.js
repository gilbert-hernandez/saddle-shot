// Record a gameplay video: `npm run record [-- out.webm]`. Needs `npm run dev` running.
// Writes videos/<timestamp>.webm (and .mp4 if ffmpeg is installed). The route (SS-9): Title, the
// Day 1 intro, and the whole Day 1 course on a fixed seed at Trot (about 80 s), with a pause on the way, then
// Day 1's Bonus Range ridden at Canter (SS-13, about 18 s) and the Tally (SS-12), ending on the Day 2
// intro. The rider is driven by the bot (src/sim/autopilot.js) through real key presses: it steers
// around obstacles, jumps the jumpable ones and shoots at targets.
import { execFileSync } from 'node:child_process';
import { mkdirSync, renameSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from '@playwright/test';
import { clickButton, openGame, openPause, waitForScene, waitFrames } from '../e2e/support.js';

const url = process.env.URL ?? 'http://localhost:5177';
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? `videos/${stamp}.webm`;
const size = { width: 960, height: 540 };
// Day 1 on this seed: the autopilot reaches the finish, scoring and crashing along the way.
const SEED = 10;
// Input bits (src/core/input.js) and the keys that send them.
const KEYS = [
  [1, 'a'],
  [2, 'd'],
  [4, 'w'],
  [8, 's'],
  [16, 'j'],
  [32, 'k'],
  [64, 'Space'],
];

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
  const running = (sceneKey) => page.evaluate((k) => window.__GAME__.scene.isActive(k), sceneKey);

  await openGame(page, `/?seed=${SEED}`);
  await page.evaluate(async () => {
    /** @type {any} */ (window).__autopilot = (await import('/src/sim/autopilot.js')).autopilot;
  });
  await show(2500);
  await clickButton(page, 'Title', 'startButton');
  await waitForScene(page, 'CourseIntro');
  // The intro moves on by itself.
  await waitForScene(page, 'UI');
  await show(1000);

  /**
   * Ride a scene with the bot: each round, ask the autopilot for a mask and press or release keys to
   * match it. `pauseAt` opens Pause once, between shots, after that tick.
   * @param {string} sceneKey
   * @param {{pace?: string, pauseAt?: number}} options
   */
  const ride = async (sceneKey, { pace = 'trot', pauseAt = Infinity } = {}) => {
    let held = 0;
    let paused = false;
    while (await running(sceneKey)) {
      const state = await page.evaluate(
        ([k, p]) => {
          const scene = window.__GAME__.scene.getScene(k);
          const mask = /** @type {any} */ (window).__autopilot(scene.engine, scene.course, { pace: p });
          return { mask, tick: scene.engine.tick };
        },
        [sceneKey, pace],
      );
      for (const [bit, key] of KEYS) {
        if ((state.mask & bit) !== 0 && (held & bit) === 0) await page.keyboard.down(key);
        else if ((state.mask & bit) === 0 && (held & bit) !== 0) await page.keyboard.up(key);
      }
      held = state.mask;
      if (!paused && state.tick > pauseAt && held === 0) {
        paused = true;
        await openPause(page);
        await show();
        await clickButton(page, 'Pause', 'resumeButton');
        await page.waitForFunction(() => !window.__GAME__.scene.isActive('Pause'));
      }
      await waitFrames(page, 1);
    }
    for (const [bit, key] of KEYS) if ((held & bit) !== 0) await page.keyboard.up(key);
  };

  await ride('Course', { pauseAt: 1200 });
  // The tournament goes on (SS-12): Day 1's Bonus Range (SS-13), the Tally, then the Day 2 intro.
  await waitForScene(page, 'BonusRange');
  await show(2000);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await ride('BonusRange', { pace: 'canter' });
  await waitForScene(page, 'Tally');
  await show(3000);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'CourseIntro');
  await show(1500);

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
