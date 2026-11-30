import { expect, test } from '@playwright/test';
import { makeInvulnerable, openGame, startCourse, waitFrames } from './support.js';

// SS-6 in the browser: holding K draws, letting go fires an arrow that lands and leaves a mark; J and
// K pressed together fire nothing; the old Q and E keys draw nothing (SS-8).

/** Make the rider invulnerable and mark every bundle collected, so nothing changes the quiver. */
function quietCourse(page) {
  return page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    const picked = scene.course.objects
      .filter((o) => o.category === 'pickup')
      .map((o) => o.row * 11 + o.col)
      .sort((a, b) => a - b);
    scene.engine = { ...scene.engine, picked };
    scene.edited = true;
  });
}

const engine = (page) => page.evaluate(() => window.__GAME__.scene.getScene('Course').engine);

test('holding and releasing K fires an arrow that lands and leaves a mark', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  await makeInvulnerable(page);
  await quietCourse(page);

  await page.keyboard.down('k');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.bow.draw >= 30);
  await page.keyboard.up('k');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.quiver === 11);
  expect((await engine(page)).arrows).toHaveLength(1);

  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').view.arrows.marks.length === 1);
  await waitFrames(page, 2);
  const after = await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    return {
      arrows: scene.engine.arrows.length,
      markShown: scene.view.arrows.markImages[0].visible,
      quiverText: window.__GAME__.scene.getScene('UI').quiverText.text,
    };
  });
  expect(after).toEqual({ arrows: 0, markShown: true, quiverText: 'QUIVER 11' });
  expect(problems).toEqual([]);
});

test('J and K pressed together fire nothing', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  await makeInvulnerable(page);
  await quietCourse(page);

  // Stop the game loop so both presses (and both releases) reach the same tick.
  const together = async (action) => {
    await page.evaluate(() => window.__GAME__.loop.sleep());
    await page.keyboard[action]('j');
    await page.keyboard[action]('k');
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

test('Q and E no longer draw the bow', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  await makeInvulnerable(page);
  await quietCourse(page);

  for (const key of ['q', 'e']) {
    await page.keyboard.down(key);
    await waitFrames(page, 20);
    expect((await engine(page)).bow.side).toBe(0);
    await page.keyboard.up(key);
  }
  expect((await engine(page)).quiver).toBe(12);
  expect(problems).toEqual([]);
});
