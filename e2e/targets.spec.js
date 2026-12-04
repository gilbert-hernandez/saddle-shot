import { expect, test } from '@playwright/test';
import { makeInvulnerable, openGame, startCourse, waitFrames } from './support.js';

// SS-7 in the browser: an arrow landing on a target scores, the HUD shows the score, a hit mark is
// left where it landed and its points pop up.

/** True when a target is 1 to 6 rows ahead of the rider, so its hit mark will be on screen. */
const targetNearby = () => {
  const { engine, course } = window.__GAME__.scene.getScene('Course');
  const row = engine.world.distance / (32 * 256);
  return course.objects.some((o) => o.category === 'target' && o.row > row + 1 && o.row < row + 6);
};

/**
 * Put an arrow in flight that lands 2 px right of the center of the next target 1 to 6 rows ahead,
 * a few ticks from now. The course is random per run, so the shot is aimed through the engine state
 * rather than keys; the engine still lands and scores it.
 */
function shootNextTarget(page) {
  return page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    const { engine, course } = scene;
    const tile = 32 * 256;
    const row = engine.world.distance / tile;
    const target = course.objects.find((o) => o.category === 'target' && o.row > row + 1 && o.row < row + 6);
    const x = target.col * tile + tile / 2 + 2 * 256;
    const y = target.row * tile + tile / 2;
    const arrow = {
      side: 1,
      fromX: engine.rider.x,
      fromY: y,
      toX: x,
      toY: y,
      age: 0,
      flight: 10,
      pace: 'trot',
      crowd: 1,
    };
    scene.engine = { ...engine, arrows: [...engine.arrows, arrow] };
    scene.edited = true;
    return target.row * 11 + target.col;
  });
}

test('an arrow landing on a target scores, leaves a hit mark and pops up its points', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  await makeInvulnerable(page);

  await page.waitForFunction(targetNearby);
  const key = await shootNextTarget(page);
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.score > 0);
  // The popup itself lasts 600 ms of game time, which a slow frame can skip, so read the last one made.
  const hit = await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    return {
      score: scene.engine.score,
      targetsHit: scene.engine.targetsHit,
      hitMarks: scene.view.arrows.hitMarks.length,
      stuckMarks: scene.view.arrows.marks.length,
      popup: scene.view.popups.last,
    };
  });
  // 2 px from the center is ring 9 on either butt, at Trot.
  expect(hit).toEqual({ score: 9, targetsHit: [key], hitMarks: 1, stuckMarks: 0, popup: '+9\nRING 9' });

  await waitFrames(page, 2);
  const shown = await page.evaluate(() => ({
    markShown: window.__GAME__.scene.getScene('Course').view.arrows.hitMarkImages[0].visible,
    scoreText: window.__GAME__.scene.getScene('UI').scoreText.text,
  }));
  expect(shown).toEqual({ markShown: true, scoreText: 'SCORE 9' });
  expect(problems).toEqual([]);
});
