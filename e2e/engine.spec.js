import { expect, test } from '@playwright/test';
import { SCRIPT_FINGERPRINT, SCRIPT_SEED } from '../tests/core/script.js';
import { makeInvulnerable, openGame, startCourse, waitFrames } from './support.js';

// The SS-3 engine in the browser: same results as Node, and the stub course runs on it.

const SUB = 256;
const engineState = (page) => page.evaluate(() => window.__GAME__.scene.getScene('Course').engine);

test('the browser runs the shared script to the fingerprint recorded in Node', async ({ page }) => {
  const problems = await openGame(page);
  const result = await page.evaluate(async (seed) => {
    const { createState, fingerprint, step } = await import('/src/core/engine.js');
    const { inputScript } = await import('/tests/core/script.js');
    let state = createState(seed);
    for (const mask of inputScript()) state = step(state, mask).state;
    return fingerprint(state);
  }, SCRIPT_SEED);
  expect(result).toBe(SCRIPT_FINGERPRINT);
  expect(problems).toEqual([]);
});

test('the course scrolls on its own, and D steers right until the trail edge', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  await makeInvulnerable(page);

  const start = await engineState(page);
  await waitFrames(page, 10);
  const later = await engineState(page);
  expect(later.world.distance).toBeGreaterThan(start.world.distance);
  expect(later.rider.x).toBe(start.rider.x);

  await page.keyboard.down('d');
  // Trail edge (224 px) less the horse's half-width (10 px).
  await page.waitForFunction((max) => window.__GAME__.scene.getScene('Course').engine.rider.x === max, 214 * SUB);
  await waitFrames(page, 10);
  const edge = await engineState(page);
  await page.keyboard.up('d');
  expect(edge.rider.x).toBe(214 * SUB);
  expect(edge.rider.vx).toBe(0);
  expect(edge.world.distance).toBeGreaterThan(later.world.distance);

  const sprite = await page.evaluate(() => {
    const course = window.__GAME__.scene.getScene('Course');
    return course.view.rider.sprite.x - course.view.ground.grass.x;
  });
  expect(sprite).toBe(214);
  expect(problems).toEqual([]);
});

test('quick taps reach the engine: W/S change pace and Space jumps', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  await makeInvulnerable(page);
  const pace = () => engineState(page).then((s) => s.rider.pace);
  // press() sends down and up at once, shorter than a tick.
  await page.keyboard.press('w');
  await waitFrames(page, 3);
  expect(await pace()).toBe('canter');
  await page.keyboard.press('ArrowUp');
  await waitFrames(page, 3);
  expect(await pace()).toBe('gallop');
  await page.keyboard.press('s');
  await waitFrames(page, 3);
  expect(await pace()).toBe('canter');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.rider.height > 0);
  expect(problems).toEqual([]);
});
