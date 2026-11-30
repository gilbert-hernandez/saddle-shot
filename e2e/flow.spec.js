import { expect, test } from '@playwright/test';
import {
  clickButton,
  openGame,
  openPause,
  startCourse,
  startRange,
  steerTo,
  waitForScene,
  waitFrames,
} from './support.js';

// The SS-1 scene flow, through real keyboard and mouse input.

const isActive = (page, key) => page.evaluate((k) => window.__GAME__.scene.isActive(k), key);
const text = (page, sceneKey, name) =>
  page.evaluate(([k, n]) => window.__GAME__.scene.getScene(k)[n].text, [sceneKey, name]);
const day = (page, sceneKey) => page.evaluate((k) => window.__GAME__.scene.getScene(k).day, sceneKey);
/** The Tally's lines. */
const tallyLines = (page) => page.evaluate(() => window.__GAME__.scene.getScene('Tally').lineTexts.map((t) => t.text));
/** How many horseshoe icons the HUD shows. */
const horseshoesShown = (page) =>
  page.evaluate(() => window.__GAME__.scene.getScene('UI').horseshoes.filter((i) => i.visible).length);
/** How far a ride's ground has scrolled (the Course's by default). */
const scrolled = (page, ride = 'Course') =>
  page.evaluate((k) => window.__GAME__.scene.getScene(k).view.ground.grass.tilePositionY, ride);
/** Set the score of a ride scene's engine. */
const setScore = (page, ride, score) =>
  page.evaluate(([k, n]) => {
    const scene = window.__GAME__.scene.getScene(k);
    scene.engine = { ...scene.engine, score: n };
    scene.edited = true;
  }, /** @type {[string, number]} */ ([ride, score]));

test('boots through Preload to Title', async ({ page }) => {
  const problems = await openGame(page);
  for (const key of ['Boot', 'Preload']) expect(await isActive(page, key)).toBe(false);
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('Title').startButton.label.text)).toBe('START');
  expect(problems).toEqual([]);
});

test('START opens the Day 1 intro, which moves on to the course by itself', async ({ page }) => {
  const problems = await openGame(page);
  await clickButton(page, 'Title', 'startButton');
  await waitForScene(page, 'CourseIntro');
  expect(await day(page, 'CourseIntro')).toBe(1);
  await waitForScene(page, 'Course');
  await waitForScene(page, 'UI');
  expect(await text(page, 'UI', 'dayText')).toBe('DAY 1');
  expect(await isActive(page, 'CourseIntro')).toBe(false);
  expect(problems).toEqual([]);
});

test('Enter skips the intro, and the course scrolls', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  const from = await scrolled(page);
  await waitFrames(page, 10);
  expect(await scrolled(page)).not.toBe(from);
  expect(problems).toEqual([]);
});

test('Esc pauses the course and its HUD; Esc and RESUME resume it; QUIT goes to Title', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);

  await openPause(page);
  expect(await page.evaluate(() => ['Course', 'UI'].map((k) => window.__GAME__.scene.isPaused(k)))).toEqual([
    true,
    true,
  ]);
  const at = await scrolled(page);
  await waitFrames(page, 10);
  expect(await scrolled(page)).toBe(at);

  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !window.__GAME__.scene.isActive('Pause'));
  await waitFrames(page, 10);
  expect(await scrolled(page)).not.toBe(at);
  expect(await page.evaluate(() => window.__GAME__.scene.isActive('UI'))).toBe(true);

  await openPause(page);
  await clickButton(page, 'Pause', 'resumeButton');
  await page.waitForFunction(() => !window.__GAME__.scene.isActive('Pause'));
  expect(await isActive(page, 'Course')).toBe(true);

  await openPause(page);
  await clickButton(page, 'Pause', 'quitButton');
  await waitForScene(page, 'Title');
  for (const key of ['Pause', 'Course', 'UI']) expect(await isActive(page, key)).toBe(false);
  expect(problems).toEqual([]);
});

test('T ends the course: Bonus Range, then Tally, then Day 2 with the run carried over', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  await setScore(page, 'Course', 31);

  await page.keyboard.press('t');
  await waitForScene(page, 'BonusRange');
  expect(await isActive(page, 'Course')).toBe(false);
  expect(await isActive(page, 'UI')).toBe(false);
  expect(await day(page, 'BonusRange')).toBe(1);
  // The intro card holds the range until START.
  await waitFrames(page, 10);
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('BonusRange').engine.tick)).toBe(0);
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('BonusRange').startButton.label.text)).toBe('START');

  await clickButton(page, 'BonusRange', 'startButton');
  await waitForScene(page, 'UI');
  await waitFrames(page, 10);
  expect(await text(page, 'UI', 'dayText')).toBe('RANGE');
  expect(await text(page, 'UI', 'timerText')).toMatch(/^TIME 1[78]$/);
  expect(await text(page, 'UI', 'scoreText')).toBe('SCORE 31');
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('BonusRange').engine.range)).toBe(true);
  await setScore(page, 'BonusRange', 40);

  await page.keyboard.press('t');
  await waitForScene(page, 'Tally');
  expect(await day(page, 'Tally')).toBe(1);
  // No crash: clean, so a horseshoe is added. T ends the range as finished, with the bonus.
  expect(await tallyLines(page)).toEqual([
    'DAY SCORE 31',
    'CLEAN COURSE +1 HORSESHOE',
    'BONUS RANGE 240',
    'RANGE FINISH +200',
    'RUN SCORE 271',
  ]);
  await waitFrames(page);

  await clickButton(page, 'Tally', 'nextButton');
  await waitForScene(page, 'CourseIntro');
  expect(await day(page, 'CourseIntro')).toBe(2);
  await waitFrames(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await waitFrames(page);
  expect(await text(page, 'UI', 'dayText')).toBe('DAY 2');
  expect(await text(page, 'UI', 'scoreText')).toBe('SCORE 271');
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('UI').timerText.visible)).toBe(false);
  expect(await horseshoesShown(page)).toBe(4);
  const engine = await page.evaluate(() => {
    const { score, horseshoes, quiver } = window.__GAME__.scene.getScene('Course').engine;
    return { score, horseshoes, quiver };
  });
  expect(engine).toEqual({ score: 0, horseshoes: 4, quiver: 12 });
  expect(problems).toEqual([]);
});

test("Day 7's Bonus Range wins the tournament, with the days and ranges summed", async ({ page }) => {
  test.slow();
  const problems = await openGame(page);
  await startCourse(page);
  for (let d = 1; d <= 7; d++) {
    if (d > 1) {
      await waitForScene(page, 'CourseIntro');
      await waitFrames(page);
      await page.keyboard.press('Enter');
      await waitForScene(page, 'UI');
      await waitFrames(page);
    }
    expect(await day(page, 'Course')).toBe(d);
    await setScore(page, 'Course', d * 10);
    await page.keyboard.press('t');
    // Every finished day, Day 7 too, has its Bonus Range.
    await waitForScene(page, 'BonusRange');
    await waitFrames(page);
    expect(await isActive(page, 'GameOver')).toBe(false);
    await page.keyboard.press('Enter');
    await waitForScene(page, 'UI');
    await waitFrames(page);
    await setScore(page, 'BonusRange', d);
    await page.keyboard.press('t');
    if (d === 7) break;
    await waitForScene(page, 'Tally');
    await waitFrames(page);
    await page.keyboard.press('Enter');
  }
  await waitForScene(page, 'GameOver');
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('GameOver').result)).toBe('won');
  expect(await text(page, 'GameOver', 'headingText')).toBe('TOURNAMENT WON');
  // Days 10 + 20 + ... + 70 = 280; ranges 1 + ... + 7 = 28, each with the 200 finishing bonus.
  expect(await text(page, 'GameOver', 'scoreText')).toBe(`SCORE ${280 + 28 + 7 * 200}`);
  expect(problems).toEqual([]);
});

test('G ends the run: GameOver, then TITLE back to Title', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);

  await page.keyboard.press('g');
  await waitForScene(page, 'GameOver');
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('GameOver').result)).toBe('lost');
  expect(await isActive(page, 'UI')).toBe(false);
  await waitFrames(page);

  await clickButton(page, 'GameOver', 'titleButton');
  await waitForScene(page, 'Title');
  expect(await isActive(page, 'GameOver')).toBe(false);
  expect(problems).toEqual([]);
});

test('the end screen shows the score; PLAY AGAIN and Enter start a new Day 1', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  // Give the run a score, then end it with the dev key.
  await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    scene.engine = { ...scene.engine, score: 42 };
    scene.edited = true;
  });
  await page.keyboard.press('g');
  await waitForScene(page, 'GameOver');
  expect(await text(page, 'GameOver', 'headingText')).toBe('GAME OVER');
  expect(await text(page, 'GameOver', 'scoreText')).toBe('SCORE 42');
  // A run ended with a dev key isn't recordable (SS-14): no score recorded, no record kept, no best line.
  expect(
    await page.evaluate(() => [
      localStorage.getItem('arcade.scores.v1.saddle-shot'),
      localStorage.getItem('saddle-shot.lastRecord'),
    ]),
  ).toEqual([null, null]);
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('GameOver').bestText)).toBeNull();
  await waitFrames(page);

  await clickButton(page, 'GameOver', 'againButton');
  await waitForScene(page, 'CourseIntro');
  expect(await day(page, 'CourseIntro')).toBe(1);
  await waitFrames(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('Course').engine.score)).toBe(0);

  await page.keyboard.press('g');
  await waitForScene(page, 'GameOver');
  await waitFrames(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'CourseIntro');
  expect(problems).toEqual([]);
});

test('Esc pauses a Bonus Range and its clock; resuming carries on', async ({ page }) => {
  // Needs game time, which runs slower than real time when the suite is busy.
  test.slow();
  const problems = await openGame(page);
  await startRange(page, 1);
  await waitFrames(page, 10);

  await openPause(page);
  expect(await page.evaluate(() => ['BonusRange', 'UI'].map((k) => window.__GAME__.scene.isPaused(k)))).toEqual([
    true,
    true,
  ]);
  const tick = () => page.evaluate(() => window.__GAME__.scene.getScene('BonusRange').engine.tick);
  const at = await tick();
  await waitFrames(page, 10);
  expect(await tick()).toBe(at);

  await clickButton(page, 'Pause', 'resumeButton');
  await page.waitForFunction(() => !window.__GAME__.scene.isActive('Pause'));
  await waitFrames(page, 10);
  expect(await tick()).toBeGreaterThan(at);
  expect(problems).toEqual([]);
});

test('a crash in a Bonus Range ends it without costing a horseshoe; G does nothing there', async ({ page }) => {
  test.slow();
  const problems = await openGame(page, '/?seed=2026');
  await startRange(page, 2, { horseshoes: 1, score: 50 });

  // G can't lose the run in a range.
  await page.keyboard.press('g');
  await waitFrames(page, 10);
  expect(await isActive(page, 'BonusRange')).toBe(true);
  expect(await isActive(page, 'GameOver')).toBe(false);

  // Ride up to 5 rows short of the first jump on the range, steer into it and don't jump.
  const x = await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('BonusRange');
    const first = scene.course.objects.find((o) => o.category === 'obstacle');
    const distance = (first.row - 5) * 32 * 256;
    scene.engine = { ...scene.engine, world: { ...scene.engine.world, distance } };
    scene.edited = true;
    return (first.col * 32 + 16) * 256;
  });
  await steerTo(page, x, 'BonusRange');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('BonusRange').engine.over);
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('BonusRange').engine.horseshoes)).toBe(1);
  expect(await text(page, 'UI', 'scoreText')).toMatch(/^SCORE \d+$/);
  expect(
    await page.evaluate(() => window.__GAME__.scene.getScene('UI').horseshoes.filter((i) => i.visible).length),
  ).toBe(1);

  await waitForScene(page, 'Tally');
  const lines = await tallyLines(page);
  expect(lines[3]).toBe('RANGE FINISH NO');
  const tournament = await page.evaluate(() => window.__GAME__.scene.getScene('Tally').tournament);
  expect(tournament).toMatchObject({ day: 3, stage: 'course', horseshoes: 1, result: null });
  expect(problems).toEqual([]);
});
