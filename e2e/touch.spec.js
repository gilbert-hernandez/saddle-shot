import { expect, test } from '@playwright/test';
import {
  makeInvulnerable,
  openGame,
  spyEvents,
  startCourseByTouch,
  tapButton,
  touchDown,
  touchLayout,
  touchMove,
  touchUp,
  waitForScene,
  waitFrames,
} from './support.js';

// SS-16: a ride played by touch alone on an emulated phone, upright and on its side (the
// mobile-portrait and mobile-landscape projects). Touch makes the same input masks as the keys.
const SEED = 2026;
const PX = 256; // sub-px per px

const engine = (page) => page.evaluate(() => window.__GAME__.scene.getScene('Course').engine);
const riderX = async (page) => (await engine(page)).rider.x;
const pace = async (page) => (await engine(page)).rider.pace;
const fired = (page) => page.evaluate(() => window.__events.filter((e) => e.type === 'fired').map((e) => e.side));

/**
 * Wait while a draw is held for `ticks` engine ticks, not frames: with the real art (SS-17) frames are
 * slower in headless software WebGL, and a draw held for a count of frames can outlast the ride's
 * next crash. Stops early if a crash cancels the draw.
 */
const holdDraw = (page, ticks = 24) =>
  page.waitForFunction((t) => {
    const { bow } = window.__GAME__.scene.getScene('Course').engine;
    return bow.draw >= t || bow.side === 0;
  }, ticks);

/** Open the game on the fixed seed and tap into Day 1's course. */
async function startByTouch(page) {
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startCourseByTouch(page);
  return problems;
}

test('taps into a course; the stick steers both ways, and not inside its dead zone', async ({ page }) => {
  const problems = await startByTouch(page);
  await makeInvulnerable(page);
  const { pad } = await touchLayout(page);
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('UI').touch.shown)).toBe(true);

  const start = await riderX(page);
  await touchDown(page, 1, pad.x, pad.y);
  await touchMove(page, 1, pad.x + 5, pad.y);
  await waitFrames(page, 20);
  expect(await riderX(page)).toBe(start);

  await touchMove(page, 1, pad.x - 30, pad.y);
  await page.waitForFunction((x) => window.__GAME__.scene.getScene('Course').engine.rider.x < x, start - 8 * PX);
  const left = await riderX(page);
  await touchMove(page, 1, pad.x + 30, pad.y);
  await page.waitForFunction((x) => window.__GAME__.scene.getScene('Course').engine.rider.x > x, left + 8 * PX);
  await touchUp(page, 1);
  expect(problems).toEqual([]);
});

test('the stick spurs again only after coming back, and reins down', async ({ page }) => {
  const problems = await startByTouch(page);
  await makeInvulnerable(page);
  const { pad } = await touchLayout(page);
  expect(await pace(page)).toBe('trot');
  await touchDown(page, 1, pad.x, pad.y);
  await touchMove(page, 1, pad.x, pad.y - 36);
  await waitFrames(page, 30);
  expect(await pace(page)).toBe('canter'); // held up: one press
  await touchMove(page, 1, pad.x, pad.y);
  await touchMove(page, 1, pad.x, pad.y - 36);
  await expect.poll(() => pace(page)).toBe('gallop');
  await touchMove(page, 1, pad.x, pad.y);
  await touchMove(page, 1, pad.x, pad.y + 36);
  await expect.poll(() => pace(page)).toBe('canter');
  await touchUp(page, 1);
  expect(problems).toEqual([]);
});

test('L and R draw while held and fire on release; a touch sliding off keeps its draw', async ({ page }) => {
  const problems = await startByTouch(page);
  await makeInvulnerable(page);
  await spyEvents(page);
  const { drawLeft, drawRight, pad } = await touchLayout(page);

  await touchDown(page, 2, drawLeft.x, drawLeft.y);
  await waitFrames(page, 30);
  expect((await engine(page)).bow.side).toBe(-1);
  await touchUp(page, 2);
  await expect.poll(() => fired(page)).toEqual(['left']);

  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.bow.reload === 0);
  await touchDown(page, 2, drawRight.x, drawRight.y);
  await waitFrames(page, 30);
  await touchUp(page, 2);
  await expect.poll(() => fired(page)).toEqual(['left', 'right']);

  // Slide off L onto the steer zone without lifting: still drawing until the touch lifts.
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.bow.reload === 0);
  await touchDown(page, 2, drawLeft.x, drawLeft.y);
  await touchMove(page, 2, pad.x, pad.y);
  await waitFrames(page, 20);
  expect((await engine(page)).bow.side).toBe(-1);
  await touchUp(page, 2);
  await expect.poll(() => fired(page)).toEqual(['left', 'right', 'left']);
  expect(problems).toEqual([]);
});

test('steer, draw and jump all at once', async ({ page }) => {
  const problems = await startByTouch(page);
  await makeInvulnerable(page);
  const { pad, drawRight, jump } = await touchLayout(page);
  const start = await riderX(page);
  await touchDown(page, 1, pad.x, pad.y);
  await touchMove(page, 1, pad.x - 30, pad.y);
  await touchDown(page, 2, drawRight.x, drawRight.y);
  await touchDown(page, 3, jump.x, jump.y);
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.rider.air > 0);
  const state = await engine(page);
  expect(state.bow.side).toBe(1);
  expect(state.rider.x).toBeLessThan(start);
  for (const id of [3, 2, 1]) await touchUp(page, id);
  expect(problems).toEqual([]);
});

test('the pause button pauses; a draw held through RESUME does not carry on', async ({ page }) => {
  const problems = await startByTouch(page);
  await makeInvulnerable(page);
  const { pause, drawRight } = await touchLayout(page);
  await touchDown(page, 2, drawRight.x, drawRight.y);
  await waitFrames(page, 10);
  expect((await engine(page)).bow.side).toBe(1);

  await touchDown(page, 5, pause.x, pause.y);
  expect(await page.evaluate(() => window.__GAME__.scene.isActive('Pause'))).toBe(false);
  await touchUp(page, 5);
  await waitForScene(page, 'Pause');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Pause').ready);
  await tapButton(page, 'Pause', 'resumeButton');
  await page.waitForFunction(
    () => window.__GAME__.scene.isActive('Course') && !window.__GAME__.scene.isActive('Pause'),
  );
  await waitFrames(page, 20);
  // Finger 2 is still on R, but the draw was let go at the pause and doesn't start again.
  expect((await engine(page)).bow.side).toBe(0);
  await touchUp(page, 2);
  await waitFrames(page, 10);
  expect((await engine(page)).bow.side).toBe(0);
  expect(problems).toEqual([]);
});

test('SOUND on the pause menu mutes by tap (SS-19), and sound started after the first tap', async ({ page }) => {
  const problems = await startByTouch(page);
  // The tap on START was the first input, so its confirm sound started.
  expect(await page.evaluate(() => window.__SOUNDS__.map((s) => s.key))).toContain('uiSelect');
  await makeInvulnerable(page);
  const { pause } = await touchLayout(page);
  await touchDown(page, 5, pause.x, pause.y);
  await touchUp(page, 5);
  await waitForScene(page, 'Pause');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Pause').ready);
  await tapButton(page, 'Pause', 'soundButton');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Pause').soundButton.label.text === 'SOUND: OFF');
  expect(await page.evaluate(() => window.__GAME__.scene.isActive('Pause'))).toBe(true);
  await page.evaluate(() => (window.__SOUNDS__.length = 0));
  await tapButton(page, 'Pause', 'resumeButton');
  await page.waitForFunction(() => !window.__GAME__.scene.isActive('Pause'));
  await waitFrames(page, 30);
  expect(await page.evaluate(() => window.__SOUNDS__)).toEqual([]);
  expect(problems).toEqual([]);
});

test('a ride played by touch replays to the same state from its recorded inputs', async ({ page }) => {
  const problems = await startByTouch(page);
  await spyEvents(page);
  const { pad, drawLeft, drawRight, jump } = await touchLayout(page);
  await touchDown(page, 1, pad.x, pad.y);
  await touchMove(page, 1, pad.x + 20, pad.y - 36);
  await touchMove(page, 1, pad.x - 20, pad.y);
  await touchDown(page, 2, drawLeft.x, drawLeft.y);
  await holdDraw(page);
  await touchUp(page, 2);
  await touchDown(page, 3, jump.x, jump.y);
  await touchUp(page, 3);
  await touchUp(page, 1);
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.bow.reload === 0);
  await touchDown(page, 2, drawRight.x, drawRight.y);
  await holdDraw(page);
  await touchUp(page, 2);
  await waitFrames(page, 30);

  const verdict = await page.evaluate(async () => {
    const scene = window.__GAME__.scene.getScene('Course');
    scene.scene.pause();
    const { playRide } = await import('/src/core/replay.js');
    const { startDay } = await import('/src/core/tournament.js');
    const { state } = playRide(startDay(scene.tournament), scene.inputs);
    return { edited: scene.edited, same: JSON.stringify(state) === JSON.stringify(scene.engine), tick: state.tick };
  });
  expect(verdict).toMatchObject({ edited: false, same: true });
  expect(verdict.tick).toBeGreaterThan(60);
  // The draws were fired (a crash on this unprotected ride may cancel the second one).
  expect((await fired(page))[0]).toBe('left');
  expect(problems).toEqual([]);
});
