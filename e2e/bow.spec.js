import { expect, test } from '@playwright/test';
import { makeInvulnerable, openGame, startCourse, waitFrames } from './support.js';

// SS-6 in the browser: holding E draws, letting go fires an arrow that lands and leaves a mark; Q and
// E pressed together fire nothing.

/** Make the rider invulnerable and mark every bundle collected, so nothing changes the quiver. */
function quietCourse(page) {
  return page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    const picked = scene.course.objects
      .filter((o) => o.category === 'pickup')
      .map((o) => o.row * 11 + o.col)
      .sort((a, b) => a - b);
    scene.engine = { ...scene.engine, picked };
  });
}

const engine = (page) => page.evaluate(() => window.__GAME__.scene.getScene('Course').engine);

test('holding and releasing E fires an arrow that lands and leaves a mark', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  await makeInvulnerable(page);
  await quietCourse(page);

  await page.keyboard.down('e');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.bow.draw >= 30);
  await page.keyboard.up('e');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.quiver === 11);
  expect((await engine(page)).arrows).toHaveLength(1);

  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').marks.length === 1);
  await waitFrames(page, 2);
  const after = await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    return {
      arrows: scene.engine.arrows.length,
      markShown: scene.markImages[0].visible,
      quiverText: window.__GAME__.scene.getScene('UI').quiverText.text,
    };
  });
  expect(after).toEqual({ arrows: 0, markShown: true, quiverText: 'QUIVER 11' });
  expect(problems).toEqual([]);
});

test('Q and E pressed together fire nothing', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  await makeInvulnerable(page);
  await quietCourse(page);

  // Stop the game loop so both presses (and both releases) reach the same tick.
  const together = async (action) => {
    await page.evaluate(() => window.__GAME__.loop.sleep());
    await page.keyboard[action]('q');
    await page.keyboard[action]('e');
    await page.evaluate(() => window.__GAME__.loop.wake());
  };
  await together('down');
  await waitFrames(page, 40);
  await together('up');
  await waitFrames(page, 5);

  const state = await engine(page);
  expect(state.quiver).toBe(12);
  expect(state.arrows).toEqual([]);
  expect(state.bow.side).toBe(0);
  expect(problems).toEqual([]);
});
