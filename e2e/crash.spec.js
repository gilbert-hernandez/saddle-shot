import { expect, test } from '@playwright/test';
import { openGame, startCourse, waitFrames } from './support.js';

// SS-5 in the browser: riding into an obstacle crashes the rider, costs a horseshoe and hides an icon.

const SUB = 256;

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
  const riderX = () => page.evaluate(() => window.__GAME__.scene.getScene('Course').engine.rider.x);

  // Steer into its lane; letting go within 8 px coasts to a stop well inside its hitbox.
  const start = await riderX();
  if (Math.abs(start - target.x) > 8 * SUB) {
    const key = target.x < start ? 'a' : 'd';
    await page.keyboard.down(key);
    await page.waitForFunction(
      (x) => Math.abs(window.__GAME__.scene.getScene('Course').engine.rider.x - x) <= 8 * 256,
      target.x,
    );
    await page.keyboard.up(key);
  }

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
  expect(after).toEqual({ crash: true, icons: [true, true, false] });
  expect(problems).toEqual([]);
});
