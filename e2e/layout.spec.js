import { expect, test } from '@playwright/test';
import {
  gameSize,
  hitStillTarget,
  makeInvulnerable,
  openGame,
  rotate,
  startCourseByTouch,
  tap,
  tapButton,
  touchDown,
  touchLayout,
  touchMove,
  touchUp,
  waitForScene,
  waitFrames,
} from './support.js';

// SS-16: the portrait and landscape screens on an emulated phone (the mobile-portrait and
// mobile-landscape projects): the game's size, where the HUD and the touch controls sit, switching
// orientation mid-course and on the end screen, and a page that never scrolls or zooms.
const SEED = 2026;
const LOSE_SEED = 232; // with no input, Day 1 is lost in about 31 seconds (see records.spec.js)
const KEY = 'arcade.scores.v1.saddle-shot';

/** The game size the window's shape calls for, as src/layout/layout.js picks it. */
function expectedSize({ width, height }) {
  if (width >= height) return { width: 960, height: 540 };
  return { width: 360, height: Math.min(780, Math.max(640, Math.floor((360 * height) / width / 2) * 2)) };
}

/** Bounds (game px) of named objects on a scene. */
const bounds = (page, sceneKey, names) =>
  page.evaluate(
    ([k, list]) => {
      const scene = window.__GAME__.scene.getScene(k);
      return Object.fromEntries(
        list.map((n) => {
          const b = scene[n].getBounds();
          return [n, { left: b.left, right: b.right, top: b.top, bottom: b.bottom }];
        }),
      );
    },
    [sceneKey, names],
  );

const inside = (inner, outer, name) => {
  expect(inner.left, name).toBeGreaterThanOrEqual(outer.left - 0.5);
  expect(inner.right, name).toBeLessThanOrEqual(outer.right + 0.5);
  expect(inner.top, name).toBeGreaterThanOrEqual(outer.top - 0.5);
  expect(inner.bottom, name).toBeLessThanOrEqual(outer.bottom + 0.5);
};

const rideState = (page) =>
  page.evaluate(() => {
    const { engine } = window.__GAME__.scene.getScene('Course');
    return { tick: engine.tick, score: engine.score, horseshoes: engine.horseshoes, quiver: engine.quiver };
  });

test('the game takes the size the window calls for, fitted and centered', async ({ page }) => {
  const problems = await openGame(page);
  const viewport = page.viewportSize();
  expect(await gameSize(page)).toEqual(expectedSize(viewport));
  const box = await page.locator('#game canvas').boundingBox();
  const size = expectedSize(viewport);
  const scale = Math.min(viewport.width / size.width, viewport.height / size.height);
  expect(Math.abs(box.width - size.width * scale)).toBeLessThan(2);
  expect(Math.abs(box.x - (viewport.width - box.width) / 2)).toBeLessThan(2);
  expect(Math.abs(box.y - (viewport.height - box.height) / 2)).toBeLessThan(2);
  expect(problems).toEqual([]);
});

test('the HUD and the touch controls sit in their places, clear of the playfield', async ({ page }) => {
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startCourseByTouch(page);
  const { width, height } = await gameSize(page);
  const playfield = await page.evaluate(() => {
    const { x, y, width: w, height: h } = window.__GAME__.scene.getScene('Course').cameras.main;
    return { left: x, right: x + w, top: y, bottom: y + h };
  });
  expect(playfield.right - playfield.left).toBe(352);
  const hudNames = ['dayText', 'scoreText', 'quiverText', 'paceText', 'crowdText', 'drawText'];
  const hud = await bounds(page, 'UI', hudNames);
  const touch = await page.evaluate(() =>
    window.__GAME__.scene.getScene('UI').touch.buttons.map((b) => {
      const r = b.sprite.getBounds();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    }),
  );
  const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  if (width < height) {
    // Portrait: the HUD in the top bar above the playfield, the buttons in the strip below it.
    for (const name of hudNames) inside(hud[name], { left: 0, right: width, top: 0, bottom: playfield.top }, name);
    for (const b of touch) inside(b, { left: 0, right: width, top: playfield.bottom, bottom: height }, 'button');
  } else {
    // Landscape: everything in the side panels.
    for (const name of hudNames) expect(overlaps(hud[name], playfield), name).toBe(false);
    for (const b of touch) expect(overlaps(b, playfield)).toBe(false);
  }
  for (const name of hudNames) for (const b of touch) expect(overlaps(hud[name], b), name).toBe(false);
  expect(problems).toEqual([]);
});

test('turning the phone mid-course switches screens, pauses, and keeps the course', async ({ page }) => {
  test.setTimeout(60_000); // two turns, each waiting on the course
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startCourseByTouch(page);
  await makeInvulnerable(page);
  const { drawLeft } = await touchLayout(page);
  await touchDown(page, 1, drawLeft.x, drawLeft.y);
  await waitFrames(page, 20);
  await touchUp(page, 1);
  await waitFrames(page, 30);
  const before = await gameSize(page);

  await rotate(page);
  // The window can pass through an in-between size while it turns: wait for the final one.
  await expect.poll(() => gameSize(page)).toEqual(expectedSize(page.viewportSize()));
  expect((await gameSize(page)).width).not.toBe(before.width);
  await waitForScene(page, 'Pause');
  const paused = await rideState(page);
  await waitFrames(page, 20);
  expect(await rideState(page)).toEqual(paused); // stopped while paused
  // The HUD follows the new screen and keeps its values.
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('UI').scoreText.text)).toBe(`SCORE ${paused.score}`);
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('UI').quiverText.text)).toBe(
    `QUIVER ${paused.quiver}`,
  );

  await page.waitForFunction(() => window.__GAME__.scene.getScene('Pause').ready);
  await tapButton(page, 'Pause', 'resumeButton');
  await page.waitForFunction((t) => window.__GAME__.scene.getScene('Course').engine.tick > t + 10, paused.tick);
  const resumed = await rideState(page);
  expect(resumed.horseshoes).toBe(paused.horseshoes);
  expect(resumed.quiver).toBe(paused.quiver);
  expect(resumed.score).toBeGreaterThanOrEqual(paused.score);

  // And back again.
  await rotate(page);
  await expect.poll(() => gameSize(page)).toEqual(before);
  await waitForScene(page, 'Pause');
  expect((await rideState(page)).tick).toBeGreaterThanOrEqual(resumed.tick);
  expect(problems).toEqual([]);
});

test('a browser bar changing the portrait height re-places the course without pausing', async ({ page }) => {
  test.skip(page.viewportSize().width > page.viewportSize().height, 'portrait only');
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startCourseByTouch(page);
  await makeInvulnerable(page);
  const { width, height } = page.viewportSize();
  const before = (await gameSize(page)).height;
  await page.setViewportSize({ width, height: height - 80 });
  await page.waitForFunction((h) => window.__GAME__.scale.gameSize.height < h, before);
  const tick = (await rideState(page)).tick;
  await page.waitForFunction((t) => window.__GAME__.scene.getScene('Course').engine.tick > t + 20, tick);
  expect(await page.evaluate(() => window.__GAME__.scene.isActive('Pause'))).toBe(false);
  const bottom = await page.evaluate(() => {
    const cam = window.__GAME__.scene.getScene('Course').cameras.main;
    return cam.y + cam.height;
  });
  expect(bottom).toBe((await gameSize(page)).height - 160);
  expect(problems).toEqual([]);
});

test('turning the phone on the end screen re-places it and records the score once', async ({ page }) => {
  test.setTimeout(180_000);
  const problems = await openGame(page, `/?seed=${LOSE_SEED}`);
  await startCourseByTouch(page);
  await waitForScene(page, 'GameOver');
  await waitFrames(page);
  const stored = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), KEY);
  expect((await stored()).pending).toHaveLength(1);
  const before = await bounds(page, 'GameOver', ['panel', 'againButton']);

  await rotate(page);
  await expect.poll(() => gameSize(page)).toEqual(expectedSize(page.viewportSize()));
  await waitFrames(page, 10);
  expect((await stored()).pending).toHaveLength(1);
  const { width, height } = await gameSize(page);
  const after = await bounds(page, 'GameOver', ['panel', 'againButton']);
  expect(after.panel).not.toEqual(before.panel);
  inside(after.panel, { left: 0, right: width, top: 0, bottom: height }, 'panel');
  inside(after.againButton, after.panel, 'PLAY AGAIN');
  await tapButton(page, 'GameOver', 'againButton');
  await waitForScene(page, 'CourseIntro');
  expect(problems).toEqual([]);
});

test('drags and double taps never scroll or zoom the page', async ({ page }) => {
  test.setTimeout(60_000); // many touch steps, each waiting on frames
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startCourseByTouch(page);
  await makeInvulnerable(page);
  const { width, height } = await gameSize(page);
  await touchDown(page, 1, width / 2, height / 2);
  await touchMove(page, 1, width / 2, height / 4);
  await touchMove(page, 1, width / 4, (height * 3) / 4);
  await touchUp(page, 1);
  await tap(page, width / 2, height / 2);
  await tap(page, width / 2, height / 2);
  await touchDown(page, 1, width / 3, height / 2);
  await touchDown(page, 2, (width * 2) / 3, height / 2);
  await touchMove(page, 1, 10, height / 2);
  await touchMove(page, 2, width - 10, height / 2);
  await touchUp(page, 1);
  await touchUp(page, 2);
  await waitFrames(page, 10);
  const view = await page.evaluate(() => ({
    scrollX: window.scrollX,
    scrollY: window.scrollY,
    scale: window.visualViewport?.scale ?? 1,
    selection: String(window.getSelection()),
    touchAction: getComputedStyle(document.querySelector('#game canvas')).touchAction,
  }));
  expect(view).toEqual({ scrollX: 0, scrollY: 0, scale: 1, selection: '', touchAction: 'none' });
  expect(problems).toEqual([]);
});

test('turning the phone keeps every ground tile on the same variant (SS-17)', async ({ page }) => {
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startCourseByTouch(page);
  await makeInvulnerable(page);
  /** Course row -> each column's texture and frame, for the rows in view. */
  const tiles = () =>
    page.evaluate(() => {
      const { ground } = window.__GAME__.scene.getScene('Course').view;
      return Object.fromEntries(
        ground.rows
          .filter((r) => r.top !== null)
          .map((r) => [-r.top / 32 - 1, r.images.map((i) => `${i.texture.key}:${i.frame.name}`).join(' ')]),
      );
    });
  // Pause first so the course doesn't scroll between the two reads.
  await page.evaluate(() => window.__GAME__.scene.getScene('Course').openPause());
  await waitForScene(page, 'Pause');
  const before = await tiles();
  await rotate(page);
  const after = await tiles();
  const shared = Object.keys(before).filter((row) => row in after);
  expect(shared.length).toBeGreaterThan(5);
  for (const row of shared) expect(after[row], `row ${row}`).toBe(before[row]);
  expect(problems).toEqual([]);
});

test('a crowd level-up flashes the crowd meter in this orientation (SS-18)', async ({ page }) => {
  const problems = await openGame(page);
  await startCourseByTouch(page);
  await makeInvulnerable(page);
  await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    const ui = window.__GAME__.scene.getScene('UI');
    window.__flashed = false;
    scene.pieces.push({ update: () => (window.__flashed ||= ui.crowdFlash?.isPlaying() ?? false) });
    scene.engine = { ...scene.engine, crowd: { ...scene.engine.crowd, meter: 2 } };
  });
  await hitStillTarget(page, 0);
  await page.waitForFunction(() => window.__flashed);
  const shown = await page.evaluate(() => window.__GAME__.scene.getScene('UI').crowdText.visible);
  expect(shown).toBe(true);
  expect(problems).toEqual([]);
});
