import { expect, test } from '@playwright/test';
import { openGame, startCourse, waitForScene, waitFrames } from './support.js';

// SS-14: runs played with real input and no state edits leave a run record that verifies with the same
// code Node uses, and record their score through Arcade Scores v1. With no input, the rider rides the
// middle lane at Trot: on this seed it loses all three horseshoes on Day 1 in about 31 seconds of game time
// (SS-18: since the hitboxes fit the art, no seed loses sooner), and on FINISH_SEED it reaches the end of Day 1.
const SEED = 232;
const FINISH_SEED = 19;
const KEY = 'arcade.scores.v1.saddle-shot';
const LAST = 'saddle-shot.lastRecord';

const text = (page, sceneKey, name) =>
  page.evaluate(([k, n]) => window.__GAME__.scene.getScene(k)[n]?.text ?? null, [sceneKey, name]);
const stored = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), key);

/** Ride with no input until the run is lost, and wait for the end screen. */
async function loseIdle(page) {
  await startCourse(page);
  await waitForScene(page, 'GameOver');
  await waitFrames(page);
}

test('a lost run records its score and leaves a run record that verifies', async ({ page }) => {
  test.setTimeout(180_000);
  const problems = await openGame(page, `/?seed=${SEED}`);
  expect(await text(page, 'Title', 'bestText')).toBeNull();
  await loseIdle(page);

  const score = await page.evaluate(() => window.__GAME__.scene.getScene('GameOver').score);
  const mode = await page.evaluate(async () => {
    const { RULES_VERSION } = await import('/src/config/rules.js');
    return `tournament-r${RULES_VERSION}`;
  });
  expect(mode).toBe('tournament-r7');
  expect(await text(page, 'GameOver', 'scoreText')).toBe(`SCORE ${score}`);
  expect(await text(page, 'GameOver', 'bestText')).toBe('NEW BEST');

  const scores = await stored(page, KEY);
  expect(scores.best[mode].score).toBe(score);
  expect(scores.pending).toHaveLength(1);
  expect(scores.pending[0]).toMatchObject({ v: 1, game: 'saddle-shot', mode, score });
  for (const value of Object.values(scores.pending[0].stats)) expect(Number.isSafeInteger(value)).toBe(true);

  const record = await stored(page, LAST);
  expect(record).toMatchObject({ seed: SEED, result: 'lost', score });
  const verdict = await page.evaluate(async (r) => {
    const { verifyRecord } = await import('/src/core/record.js');
    return verifyRecord(r);
  }, record);
  expect(verdict).toMatchObject({ ok: true });
  expect(scores.pending[0].timeMs).toBe(Math.floor((record.ticks * 1000) / 60));

  // Back at the title the best shows; the same run again ties it, which isn't a new best.
  await page.keyboard.press('Enter');
  await waitForScene(page, 'CourseIntro');
  await page.evaluate(() => window.__GAME__.scene.getScene('CourseIntro').scene.start('Title'));
  await waitForScene(page, 'Title');
  await waitFrames(page);
  expect(await text(page, 'Title', 'bestText')).toBe(`BEST ${score}`);
  await loseIdle(page);
  expect(await text(page, 'GameOver', 'bestText')).toBe(`BEST ${score}`);
  expect((await stored(page, KEY)).pending).toHaveLength(2);
  expect(problems).toEqual([]);
});

test('a framed run is posted to the page that frames it', async ({ page }) => {
  test.setTimeout(180_000);
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto(`/e2e/frame.html?seed=${SEED}`);
  const frame = page.frameLocator('#game');
  const game = page.frames().find((f) => f !== page.mainFrame()) ?? page.mainFrame();
  await game.waitForFunction(() => window.__GAME__?.scene.isActive('Title'));
  await frame.locator('canvas').click({ position: { x: 20, y: 20 } });
  await page.keyboard.press('Enter');
  await game.waitForFunction(() => window.__GAME__.scene.isActive('CourseIntro'));
  await page.keyboard.press('Enter');
  await game.waitForFunction(() => window.__GAME__.scene.isActive('GameOver'), null, { timeout: 60_000 });
  const score = await game.evaluate(() => window.__GAME__.scene.getScene('GameOver').score);
  await expect.poll(() => page.evaluate(() => window.__messages.length)).toBe(1);
  const [message] = await page.evaluate(() => window.__messages);
  expect(message).toMatchObject({ type: 'arcade:score', game: 'saddle-shot', mode: 'tournament-r7', score });
  const pending = await game.evaluate((k) => JSON.parse(localStorage.getItem(k)).pending, KEY);
  expect(pending.map((e) => e.id)).toEqual([message.id]);
  expect(problems).toEqual([]);
});

test('blocked storage leaves the end screen working with no best line', async ({ page }) => {
  test.setTimeout(180_000);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('storage blocked');
      },
    });
  });
  const problems = await openGame(page, `/?seed=${SEED}`);
  expect(await text(page, 'Title', 'bestText')).toBeNull();
  await loseIdle(page);
  const score = await page.evaluate(() => window.__GAME__.scene.getScene('GameOver').score);
  expect(await text(page, 'GameOver', 'scoreText')).toBe(`SCORE ${score}`);
  expect(await text(page, 'GameOver', 'bestText')).toBeNull();
  expect(problems).toEqual([]);
});

test("the Tally's course stats match the day record", async ({ page }) => {
  test.setTimeout(180_000);
  const problems = await openGame(page, `/?seed=${FINISH_SEED}`);
  await startCourse(page);
  await waitForScene(page, 'BonusRange');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__GAME__.scene.isActive('Tally'), null, { timeout: 60_000 });
  await waitFrames(page);
  const { lines, day } = await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Tally');
    return { lines: scene.lineTexts.map((t) => t.text), day: scene.tournament.days[0] };
  });
  const { stats } = day;
  const accuracy = stats.landed === 0 ? '-' : `${Math.floor((stats.hits * 100) / stats.landed)}%`;
  expect(lines.slice(0, 6)).toEqual([
    `DAY SCORE ${day.score}`,
    `ACCURACY ${accuracy}`,
    `BULLSEYES ${stats.bullseyes}`,
    `DEAD CENTERS ${stats.deadCenters}`,
    `CROWD PEAK x${stats.crowdPeak}`,
    `PACE BONUS ${stats.paceBonus}`,
  ]);
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('Tally').tournament.recordable)).toBe(true);
  expect(problems).toEqual([]);
});
