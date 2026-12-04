import { expect, test } from '@playwright/test';
import { FLOW } from '../src/config/flow.js';
import { RULES } from '../src/config/rules.js';
import {
  clickButton,
  loadAimHelpers,
  makeInvulnerable,
  nextTarget,
  openGame,
  openPause,
  rideTo,
  shootAt,
  waitForScene,
  waitFrames,
} from './support.js';

// SS-15: the whole game flow in one walk, through real keyboard and mouse input: Title, the Day 1
// intro and its hint, a course (the HUD's draw meter, a hit popup with its ring), the pause menu,
// the Bonus Range, the Tally, the Day 2 intro, the end screen with its breakdown, and PLAY AGAIN.
// Helpers only keep the rider out of crashes and skip most of the course, so the walk stays short.

const SEED = 2026;

const isActive = (page, key) => page.evaluate((k) => window.__GAME__.scene.isActive(k), key);
const text = (page, sceneKey, name) =>
  page.evaluate(([k, n]) => window.__GAME__.scene.getScene(k)[n].text, [sceneKey, name]);
/** The HUD's draw meter: its label and how much of the bar shows (0..1). */
const drawMeter = (page) =>
  page.evaluate(() => {
    const ui = window.__GAME__.scene.getScene('UI');
    return { label: ui.drawText.text, shown: ui.drawFill._crop.width / ui.drawFill.width };
  });
const draw = (page) => page.evaluate(() => window.__GAME__.scene.getScene('Course').engine.bow.draw);

test('Title to the end screen and back to Day 1, through every screen', async ({ page }) => {
  test.setTimeout(240_000);
  const problems = await openGame(page, `/?seed=${SEED}`);
  await loadAimHelpers(page);

  // Title → the Day 1 intro with its hint.
  await clickButton(page, 'Title', 'startButton');
  await waitForScene(page, 'CourseIntro');
  expect(await text(page, 'CourseIntro', 'hintText')).toBe(FLOW.introHints[0]);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await waitFrames(page);
  expect(await text(page, 'UI', 'dayText')).toBe('DAY 1');
  await makeInvulnerable(page);

  // The HUD's draw meter follows a held J, full at full draw, and empties after the release.
  expect(await drawMeter(page)).toEqual({ label: 'DRAW', shown: 0 });
  await page.keyboard.down('j');
  await page.waitForFunction((n) => window.__GAME__.scene.getScene('Course').engine.bow.draw >= n, 10);
  await waitFrames(page, 1);
  const partway = await drawMeter(page);
  expect(partway.label).toBe('DRAW L');
  expect(partway.shown).toBeGreaterThan(0);
  expect(partway.shown).toBeLessThan(1);
  await page.waitForFunction(
    (n) => window.__GAME__.scene.getScene('Course').engine.bow.draw >= n,
    RULES.bow.fullDrawTicks + 2,
  );
  await waitFrames(page, 1);
  expect(await drawMeter(page)).toEqual({ label: 'DRAW L', shown: 1 });
  expect(await draw(page)).toBeGreaterThan(0);
  await page.keyboard.up('j');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.bow.side === 0);
  await waitFrames(page, 2);
  expect(await drawMeter(page)).toEqual({ label: 'DRAW', shown: 0 });

  // Shoot what comes until a hit pops up its points and ring.
  while (!(await page.evaluate(() => window.__GAME__.scene.getScene('Course').engine.targetsHit.length > 0))) {
    const next = await nextTarget(page);
    if (next) await shootAt(page, next.side);
    else await waitFrames(page, 5);
  }
  const popups = await page.evaluate(() => window.__GAME__.scene.getScene('Course').view.popups.recent);
  expect(popups.some((label) => /^\+\d+\nRING \d+( ×\d)?(\nDEAD CENTER)?$/.test(label))).toBe(true);

  // The pause menu: RESUME carries on.
  await openPause(page);
  await clickButton(page, 'Pause', 'resumeButton');
  await page.waitForFunction(() => !window.__GAME__.scene.isActive('Pause'));

  // Skip to just short of the finish, then ride across it into the Bonus Range.
  await page.evaluate(async () => {
    const { finishLine } = await import('/src/core/course.js');
    /** @type {any} */ (window).__finishRow = finishLine(window.__GAME__.scene.getScene('Course').course) / (32 * 256);
  });
  const finishRow = await page.evaluate(() => /** @type {any} */ (window).__finishRow);
  await rideTo(page, finishRow, 6);
  await waitForScene(page, 'BonusRange');
  await waitFrames(page);
  await clickButton(page, 'BonusRange', 'startButton');
  await waitForScene(page, 'UI');
  expect(await text(page, 'UI', 'dayText')).toBe('RANGE');
  await makeInvulnerable(page, 'BonusRange');
  await page.keyboard.press('w');
  while (await isActive(page, 'BonusRange')) {
    const next = await nextTarget(page, 'BonusRange');
    if (next) await shootAt(page, next.side, 'BonusRange');
    else await waitFrames(page, 5);
  }

  // The Tally, then the Day 2 intro with its own hint.
  await waitForScene(page, 'Tally');
  const lines = await page.evaluate(() => window.__GAME__.scene.getScene('Tally').lineTexts.map((t) => t.text));
  expect(lines[0]).toMatch(/^DAY SCORE [1-9]\d*$/);
  expect(lines.at(-1)).toMatch(/^RUN SCORE \d+$/);
  await waitFrames(page);
  await clickButton(page, 'Tally', 'nextButton');
  await waitForScene(page, 'CourseIntro');
  expect(await text(page, 'CourseIntro', 'hintText')).toBe(FLOW.introHints[1]);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await waitFrames(page);

  // End the run with the dev key: GAME OVER with the breakdown.
  await page.keyboard.press('g');
  await waitForScene(page, 'GameOver');
  const end = await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('GameOver');
    const { tournament } = scene.scene.settings.data;
    return {
      heading: scene.headingText.text,
      score: scene.scoreText.text,
      rows: scene.dayTexts.map((t) => t.text),
      summary: scene.summaryTexts.map((t) => t.text),
      runScore: tournament.score,
      days: tournament.days.map((d) => [d.day, d.score, d.range ? d.range.points : null]),
    };
  });
  expect(end.heading).toBe('GAME OVER');
  expect(end.score).toBe(`SCORE ${end.runScore}`);
  const [day1, day2] = end.days;
  expect(end.rows).toEqual([
    'DAY  COURSE  RANGE',
    `${'1'.padEnd(4)}${String(day1[1]).padStart(7)}${String(day1[2]).padStart(7)}`,
    `${'2'.padEnd(4)}${String(day2[1]).padStart(7)}${'-'.padStart(7)}`,
  ]);
  expect(day1[1] + day1[2] + day2[1]).toBe(end.runScore);
  expect(end.summary).toEqual(['CLEAN COURSES 1', 'RANGES FINISHED 1']);

  // PLAY AGAIN: a new Day 1.
  await waitFrames(page);
  await clickButton(page, 'GameOver', 'againButton');
  await waitForScene(page, 'CourseIntro');
  expect(await text(page, 'CourseIntro', 'hintText')).toBe(FLOW.introHints[0]);
  expect(problems).toEqual([]);
});
