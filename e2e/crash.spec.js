import { expect, test } from '@playwright/test';
import { openGame, startCourse, steerTo, waitFrames } from './support.js';

// SS-5 in the browser: riding into an obstacle crashes the rider, costs a horseshoe and hides an icon.

test('steering into the first obstacle costs a horseshoe', async ({ page }) => {
  // Rides to the first obstacle in game time, which runs slower than real time when the suite is busy.
  test.slow();
  const problems = await openGame(page);
  await startCourse(page);

  // The first obstacle the rider meets, other than mud, and the x of its lane.
  const target = await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    const first = scene.course.objects.find((o) => o.category === 'obstacle' && o.kind !== 'mud');
    return { kind: first.kind, x: (first.col * 32 + 16) * 256 };
  });
  await steerTo(page, target.x);

  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.horseshoes === 2, null, {
    timeout: 20_000,
  });
  await waitFrames(page, 2);
  const after = await page.evaluate(() => {
    const course = window.__GAME__.scene.getScene('Course');
    const ui = window.__GAME__.scene.getScene('UI');
    return {
      crash: course.engine.rider.crash > 0 || course.engine.rider.safe > 0,
      icons: ui.horseshoes.map((icon) => icon.visible),
    };
  });
  // The HUD has a slot for each horseshoe a run can hold (SS-12); two are left.
  expect(after).toEqual({ crash: true, icons: [true, true, false, false, false] });
  expect(problems).toEqual([]);
});
