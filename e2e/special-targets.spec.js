import { expect, test } from '@playwright/test';
import { makeInvulnerable, openGame, rideTo, startDay, waitFrames } from './support.js';

// SS-11 in the browser: a pennant pays double, and a moving target is hit where it will be when the
// arrow lands, with its hit mark riding along with it.

/** Day 5 on this seed has a rider-carried target at row 32 and a pennant at row 70. */
const SEED = 123;

/**
 * Put an arrow in flight that lands `flight` ticks from now `dx` px right of where the first `kind`
 * target's center will be on its landing tick, computed with the engine's own targetCenter. The
 * engine still lands and scores it.
 * @returns {Promise<number>} the target's tile key
 */
function shootAhead(page, kind, dx = 0, flight = 8) {
  return page.evaluate(
    async ([k, offset, f]) => {
      const { targetCenter } = await import('/src/core/targets.js');
      const scene = window.__GAME__.scene.getScene('Course');
      const { engine, course } = scene;
      const target = course.objects.find((o) => o.kind === k);
      // It lands in the step run at tick + f - 1, which starts with the rider f - 1 ticks further on.
      const clock = { tick: engine.tick + f - 1, distance: engine.world.distance + engine.rider.speed * (f - 1) };
      const c = targetCenter(target, clock);
      const arrow = {
        side: 1,
        fromX: engine.rider.x,
        fromY: c.y,
        toX: c.x + offset * 256,
        toY: c.y,
        age: 0,
        flight: f,
        pace: 'trot',
        crowd: 1,
      };
      scene.engine = { ...engine, arrows: [...engine.arrows, arrow] };
      scene.edited = true;
      return target.row * 11 + target.col;
    },
    [kind, dx, flight],
  );
}

test('a pennant hit scores twice its ring', async ({ page }) => {
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startDay(page, 5);
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('Course').day)).toBe(5);
  await makeInvulnerable(page);
  await rideTo(page, 70, 4);
  await waitFrames(page, 2);

  const key = await shootAhead(page, 'pennant', 2);
  await page.waitForFunction((k) => window.__GAME__.scene.getScene('Course').engine.targetsHit.includes(k), key);
  // 2 px from a pennant's center is ring 8: 16 points at Trot.
  const hit = await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    return { score: scene.engine.score, popup: scene.view.popups.last };
  });
  expect(hit).toEqual({ score: 16, popup: '+16\nRING 8' });
  expect(problems).toEqual([]);
});

test('a rider-carried target is hit where it will be, and its hit mark rides with it', async ({ page }) => {
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startDay(page, 5);
  await makeInvulnerable(page);
  await rideTo(page, 32, 6);
  await waitFrames(page, 2);

  const key = await shootAhead(page, 'targetCarried');
  await page.waitForFunction((k) => window.__GAME__.scene.getScene('Course').engine.targetsHit.includes(k), key);

  // The carrier rides on, so the mark's world position moves; a mark on a still target wouldn't.
  const markY = () =>
    page.evaluate(() => {
      const image = window.__GAME__.scene.getScene('Course').view.arrows.hitMarkImages[0];
      return { y: image.y, visible: image.visible };
    });
  const before = await markY();
  await waitFrames(page, 10);
  const after = await markY();
  expect(before.visible).toBe(true);
  expect(after.y).toBeLessThan(before.y); // up the screen: forward along the course
  expect(problems).toEqual([]);
});
