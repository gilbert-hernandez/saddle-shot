import { expect, test } from '@playwright/test';
import { makeInvulnerable, openGame, setCrowd, startCourse, waitFrames } from './support.js';

// SS-10 in the browser: the HUD follows the crowd, a hit that fills the meter calls a Royal Volley,
// the next release fires three arrows, and an arrow in a spectator costs points and crowd.

/** Day 1 on this seed has targets from row 2 and spectators at rows 24 and 28. */
const SEED = 2026;

/** True when an object of `category` is 2 to 6 rows ahead of the rider. */
const ahead = (category) => {
  const { engine, course } = window.__GAME__.scene.getScene('Course');
  const row = engine.world.distance / (32 * 256);
  return course.objects.some((o) => o.category === category && o.row > row + 2 && o.row < row + 6);
};

/**
 * Put an arrow in flight that lands `dx` px right of the center of the next object of `category`
 * 2 to 6 rows ahead, a few ticks from now, as if fired at crowd multiplier `crowd`. The engine still
 * lands and scores it.
 * @returns {Promise<number>} the object's tile key
 */
function shootNext(page, category, dx = 0, crowd = 1) {
  return page.evaluate(
    ([cat, offset, fired]) => {
      const scene = window.__GAME__.scene.getScene('Course');
      const { engine, course } = scene;
      const tile = 32 * 256;
      const row = engine.world.distance / tile;
      const object = course.objects.find((o) => o.category === cat && o.row > row + 2 && o.row < row + 6);
      const x = object.col * tile + tile / 2 + offset * 256;
      const y = object.row * tile + tile / 2;
      const arrow = {
        side: 1,
        fromX: engine.rider.x,
        fromY: y,
        toX: x,
        toY: y,
        age: 0,
        flight: 6,
        pace: 'trot',
        crowd: fired,
      };
      scene.engine = { ...engine, arrows: [...engine.arrows, arrow] };
      scene.edited = true;
      return object.row * 11 + object.col;
    },
    [category, dx, crowd],
  );
}

const hud = (page) =>
  page.evaluate(() => {
    const ui = window.__GAME__.scene.getScene('UI');
    return { crowd: ui.crowdText.text, volley: ui.volleyText.text, fill: ui.crowdFill._crop.width };
  });

test('a hit that fills the meter calls a Royal Volley, and the next release fires three arrows', async ({ page }) => {
  test.slow();
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startCourse(page);
  await makeInvulnerable(page);
  await setCrowd(page, { meter: 11, peak: 4 });
  await waitFrames(page, 2);
  const before = await hud(page);
  expect(before.crowd).toBe('CROWD ×4');

  await page.waitForFunction(ahead, 'target');
  // 2 px from the center is ring 9: an inner-ring hit.
  await shootNext(page, 'target', 2);
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.crowd.volley);
  await waitFrames(page, 2);
  const called = await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    return {
      crowd: scene.engine.crowd,
      popup: scene.view.popups.last,
      recent: scene.view.popups.recent,
      flourish: scene.view.rider.flourish.visible,
    };
  });
  expect(called.crowd).toEqual({ meter: 12, volley: true, peak: 5 });
  expect(called.popup).toBe('ROYAL VOLLEY!');
  // The hit's popup, just before (SS-15): ring 9 at Trot; the injected arrow was fired at ×1.
  expect(called.recent.at(-2)).toBe('+9\nRING 9');
  const shown = await hud(page);
  expect(shown.crowd).toBe('CROWD ×5');
  expect(shown.volley).toBe('ROYAL VOLLEY');
  expect(shown.fill).toBeGreaterThan(before.fill);

  // Hold Draw Right to full draw (a ~34-tick flight), then let go.
  const quiver = await page.evaluate(() => window.__GAME__.scene.getScene('Course').engine.quiver);
  await page.keyboard.down('k');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.bow.draw >= 40);
  await page.keyboard.up('k');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.arrows.length === 3);
  const after = await page.evaluate(() => {
    const { engine } = window.__GAME__.scene.getScene('Course');
    return { quiver: engine.quiver, crowd: engine.crowd, crowds: engine.arrows.map((a) => a.crowd) };
  });
  expect(after.quiver).toBe(quiver - 1);
  expect(after.crowd).toEqual({ meter: 6, volley: false, peak: 5 });
  expect(after.crowds).toEqual([5, 5, 5]);
  await waitFrames(page, 2);
  const spent = await hud(page);
  expect(spent.crowd).toBe('CROWD ×3');
  expect(spent.volley).toBe('');

  // A hit fired at ×3 shows the multiplier under its points (SS-15): ring 9 at Trot, 27 points.
  await page.waitForFunction(ahead, 'target');
  await shootNext(page, 'target', 2, 3);
  await page.waitForFunction(() =>
    window.__GAME__.scene.getScene('Course').view.popups.recent.includes('+27\nRING 9 ×3'),
  );
  expect(problems).toEqual([]);
});

test('an arrow in a spectator costs points and crowd and floats the loss', async ({ page }) => {
  test.slow();
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startCourse(page);
  await makeInvulnerable(page);
  // Gallop to the spectators.
  await page.keyboard.press('w');
  await page.keyboard.press('w');
  await page.waitForFunction(ahead, 'penalty', { timeout: 30_000 });
  await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    scene.engine = { ...scene.engine, score: 100, crowd: { meter: 6, volley: false, peak: 3 } };
    scene.edited = true;
  });
  await shootNext(page, 'penalty');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.score < 100);
  await waitFrames(page, 2);
  const result = await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    return {
      score: scene.engine.score,
      meter: scene.engine.crowd.meter,
      popup: scene.view.popups.last,
      scoreText: window.__GAME__.scene.getScene('UI').scoreText.text,
    };
  });
  // Day 1's penalty objects are spectators: 20 points and 3 meter.
  expect(result).toEqual({ score: 80, meter: 3, popup: '-20', scoreText: 'SCORE 80' });
  expect((await hud(page)).crowd).toBe('CROWD ×2');
  expect(problems).toEqual([]);
});
