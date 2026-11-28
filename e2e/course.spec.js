import { expect, test } from '@playwright/test';
import { openGame, startCourse } from './support.js';

// The SS-4 course in the browser: the scene draws the course the builder makes for its day and seed.

test('Day 1 draws the built course, and its obstacles scroll into view', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);

  const same = await page.evaluate(async () => {
    const { buildCourse } = await import('/src/core/course.js');
    const scene = window.__GAME__.scene.getScene('Course');
    const expected = buildCourse(1, scene.seed);
    return {
      equal: JSON.stringify(scene.course) === JSON.stringify(expected),
      day: scene.course.day,
      images: scene.view.objects.items.length,
      objects: expected.objects.length,
    };
  });
  expect(same).toEqual({ equal: true, day: 1, images: same.objects, objects: same.objects });

  // Gallop so the opening calm segment passes quickly.
  await page.keyboard.press('w');
  await page.keyboard.press('w');
  await page.waitForFunction(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    return scene.view.objects.items.some(
      ({ image }, i) => scene.course.objects[i].category === 'obstacle' && image.visible,
    );
  });
  expect(problems).toEqual([]);
});
