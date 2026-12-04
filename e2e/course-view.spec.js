import { expect, test } from '@playwright/test';
import {
  blurWindow,
  clickButton,
  focusWindow,
  makeInvulnerable,
  openGame,
  startCourse,
  waitFrames,
} from './support.js';

// SS-8 in the browser: the course view, camera, aim marker and keyboard layer.

/** The rider's on-screen position, the camera and the aim, read between frames. */
const look = (page) =>
  page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    const { rider, aim } = scene.view;
    const camera = scene.cameras.main;
    return {
      riderX: rider.sprite.x,
      riderScreenY: rider.sprite.y - camera.scrollY,
      scrollY: camera.scrollY,
      height: scene.scale.height,
      distance: scene.engine.world.distance,
      pace: scene.engine.rider.pace,
      draw: scene.engine.bow.draw,
      aim: aim.last,
      markerShown: aim.marker.visible,
      ringDrawn: aim.ring.commandBuffer.length > 0,
    };
  });

/** Waits until the camera has eased to the current pace's height. */
const settled = (page) =>
  page.waitForFunction(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    const target = scene.layout.course.rider[scene.engine.rider.pace].y;
    return Math.abs(scene.anchorY - target) < 0.5;
  });

/** Spurs once per pace step, waiting for each (two taps within one tick count as one). */
async function spurTo(page, pace) {
  for (const next of ['canter', 'gallop']) {
    await page.keyboard.press('w');
    await page.waitForFunction((p) => window.__GAME__.scene.getScene('Course').engine.rider.pace === p, next);
    if (next === pace) return;
  }
}

const waitDraw = (page, ticks) =>
  page.waitForFunction((t) => window.__GAME__.scene.getScene('Course').engine.bow.draw >= t, ticks);

test('the camera follows the distance and keeps the rider low, lower at Gallop', async ({ page }) => {
  // Waits on the camera's ease twice in game time, which runs slower than real time when the suite is busy.
  test.slow();
  const problems = await openGame(page);
  await startCourse(page);
  await makeInvulnerable(page);

  await settled(page);
  const trot = await look(page);
  expect(trot.pace).toBe('trot');
  expect(trot.riderScreenY).toBeGreaterThanOrEqual((2 * trot.height) / 3);
  await waitFrames(page, 20);
  const later = await look(page);
  expect(later.distance).toBeGreaterThan(trot.distance);
  expect(later.scrollY).toBeLessThan(trot.scrollY);

  await spurTo(page, 'gallop');
  await settled(page);
  const gallop = await look(page);
  expect(gallop.riderScreenY).toBeGreaterThan(trot.riderScreenY + 1);
  expect(gallop.riderScreenY).toBeLessThan(gallop.height);

  // Steering moves the sprite.
  await page.keyboard.down('d');
  await page.waitForFunction(
    (x) => window.__GAME__.scene.getScene('Course').view.rider.sprite.x > x + 8,
    gallop.riderX,
  );
  await page.keyboard.up('d');
  expect(problems).toEqual([]);
});

test('K shows the aim marker, farther ahead at Gallop, with a ring once the aim wobbles', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  await makeInvulnerable(page);

  /** How far ahead of the rider a full draw's marker is, px. */
  const fullDrawAhead = async () => {
    await page.keyboard.down('k');
    await waitDraw(page, 40);
    const at = await look(page);
    await page.keyboard.up('k');
    expect(at.markerShown).toBe(true);
    expect(at.aim.x).toBeGreaterThan(at.riderX);
    // The marker's world y is -aim y; the rider's is -distance.
    return (at.aim.aim.y - at.distance) / 256;
  };

  const trotAhead = await fullDrawAhead();
  await spurTo(page, 'gallop');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.bow.reload === 0);
  const gallopAhead = await fullDrawAhead();
  expect(gallopAhead).toBeGreaterThan(trotAhead);

  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.bow.reload === 0);
  await page.keyboard.down('k');
  await waitDraw(page, 70);
  const wobbling = await look(page);
  expect(wobbling.aim.aim.wobble).toBeGreaterThan(0);
  expect(wobbling.ringDrawn).toBe(true);
  await page.keyboard.up('k');
  await waitFrames(page, 2);
  expect((await look(page)).markerShown).toBe(false);
  expect(problems).toEqual([]);
});

test('a release lands where the marker was', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  await makeInvulnerable(page);

  await page.keyboard.down('k');
  await waitDraw(page, 20);
  // Stop the loop so the marker read and the release are one tick apart.
  await page.evaluate(() => window.__GAME__.loop.sleep());
  const before = await look(page);
  await page.keyboard.up('k');
  await page.evaluate(() => window.__GAME__.loop.wake());
  expect(before.aim.clamped).toBe(false);

  await page.waitForFunction(() => {
    const { arrows } = window.__GAME__.scene.getScene('Course').view;
    return arrows.marks.length + arrows.hitMarks.length === 1;
  });
  const mark = await page.evaluate(() => {
    const { arrows } = window.__GAME__.scene.getScene('Course').view;
    return arrows.marks[0] ?? arrows.hitMarks[0];
  });
  expect(Math.abs(mark.x - before.aim.x)).toBeLessThanOrEqual(4);
  expect(Math.abs(mark.y - before.aim.y)).toBeLessThanOrEqual(4);
  expect(problems).toEqual([]);
});

test('focus loss lets go of a held draw, and game keys do not scroll the page', async ({ page }) => {
  const problems = await openGame(page);
  await startCourse(page);
  await makeInvulnerable(page);

  await page.keyboard.down('j');
  await waitDraw(page, 10);
  await blurWindow(page);
  // Focus loss opens Pause (SS-15); the draw is let go once the course carries on.
  await page.waitForFunction(
    () => window.__GAME__.scene.isActive('Pause') && window.__GAME__.scene.getScene('Pause').ready,
  );
  await focusWindow(page);
  await clickButton(page, 'Pause', 'resumeButton');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.bow.side === 0);
  await waitFrames(page, 5);
  // Still released: the key is down, but it acts again only once pressed again.
  expect((await look(page)).draw).toBe(0);
  await page.keyboard.up('j');

  await page.evaluate(() => (document.body.style.height = '3000px'));
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await waitFrames(page, 5);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(problems).toEqual([]);
});
