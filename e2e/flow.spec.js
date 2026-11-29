import { expect, test } from '@playwright/test';
import { clickButton, openGame, openPause, startCourse, waitForScene, waitFrames } from './support.js';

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
/** How far the course ground has scrolled. */
const scrolled = (page) =>
  page.evaluate(() => window.__GAME__.scene.getScene('Course').view.ground.grass.tilePositionY);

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
  await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    scene.engine = { ...scene.engine, score: 31 };
  });

  await page.keyboard.press('t');
  await waitForScene(page, 'BonusRange');
  expect(await isActive(page, 'Course')).toBe(false);
  expect(await isActive(page, 'UI')).toBe(false);
  expect(await day(page, 'BonusRange')).toBe(1);
  await waitFrames(page);

  await page.keyboard.press('Enter');
  await waitForScene(page, 'Tally');
  expect(await day(page, 'Tally')).toBe(1);
  // No crash: clean, so a horseshoe is added.
  expect(await tallyLines(page)).toEqual(['DAY SCORE 31', 'CLEAN COURSE +1 HORSESHOE', 'RUN SCORE 31']);
  await waitFrames(page);

  await clickButton(page, 'Tally', 'nextButton');
  await waitForScene(page, 'CourseIntro');
  expect(await day(page, 'CourseIntro')).toBe(2);
  await waitFrames(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await waitFrames(page);
  expect(await text(page, 'UI', 'dayText')).toBe('DAY 2');
  expect(await text(page, 'UI', 'scoreText')).toBe('SCORE 31');
  expect(await horseshoesShown(page)).toBe(4);
  const engine = await page.evaluate(() => {
    const { score, horseshoes, quiver } = window.__GAME__.scene.getScene('Course').engine;
    return { score, horseshoes, quiver };
  });
  expect(engine).toEqual({ score: 0, horseshoes: 4, quiver: 12 });
  expect(problems).toEqual([]);
});

test('finishing Day 7 wins the tournament, with the days summed', async ({ page }) => {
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
    await page.evaluate((n) => {
      const scene = window.__GAME__.scene.getScene('Course');
      scene.engine = { ...scene.engine, score: n * 10 };
    }, d);
    await page.keyboard.press('t');
    if (d === 7) break;
    await waitForScene(page, 'BonusRange');
    await waitFrames(page);
    await page.keyboard.press('Enter');
    await waitForScene(page, 'Tally');
    await waitFrames(page);
    await page.keyboard.press('Enter');
  }
  await waitForScene(page, 'GameOver');
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('GameOver').result)).toBe('won');
  expect(await text(page, 'GameOver', 'headingText')).toBe('TOURNAMENT WON');
  expect(await text(page, 'GameOver', 'scoreText')).toBe('SCORE 280');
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
  });
  await page.keyboard.press('g');
  await waitForScene(page, 'GameOver');
  expect(await text(page, 'GameOver', 'headingText')).toBe('GAME OVER');
  expect(await text(page, 'GameOver', 'scoreText')).toBe('SCORE 42');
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
