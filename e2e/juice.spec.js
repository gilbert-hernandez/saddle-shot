import { expect, test } from '@playwright/test';
import { hitStillTarget, makeInvulnerable, openGame, rideTo, spyEvents, startCourse, steerTo } from './support.js';

// SS-18 in the browser: a crash shakes the course camera (not the HUD), a dead-center hit holds the
// ticks for a moment, and both are skipped while the browser prefers reduced motion. Frames are slow
// in headless WebGL, so every check reads a per-frame log written by the ride itself, never a count
// of frames.

/** Log, every drawn frame, the engine tick, whether a hit-stop holds and which cameras shake. */
function logFrames(page) {
  return page.evaluate(() => {
    window.__frames = [];
    const scene = window.__GAME__.scene.getScene('Course');
    const ui = window.__GAME__.scene.getScene('UI');
    scene.pieces.push({
      update: (state) =>
        window.__frames.push({
          tick: state.tick,
          holding: scene.hitStop.holding(),
          shaking: scene.cameras.main.shakeEffect.isRunning,
          hudShaking: ui.cameras.main.shakeEffect.isRunning,
        }),
    });
  });
}

const frames = (page) => page.evaluate(() => window.__frames);
const eventOf = (page, type) => page.evaluate((t) => window.__events.find((e) => e.type === t) ?? null, type);

/** Steer into the first obstacle (not mud) a few rows ahead and wait for the crash. */
async function crash(page) {
  // Out of any earlier crash, and no longer protected.
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.rider.crash === 0);
  await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    scene.engine = { ...scene.engine, rider: { ...scene.engine.rider, safe: 0 } };
    scene.edited = true;
  });
  const first = await page.evaluate(() =>
    window.__GAME__.scene
      .getScene('Course')
      .course.objects.find((o) => o.category === 'obstacle' && o.kind !== 'mud' && o.row > 8),
  );
  await rideTo(page, first.row, 4);
  await steerTo(page, (first.col * 32 + 16) * 256);
  await page.waitForFunction(() => window.__events.some((e) => e.type === 'crashed'), null, { timeout: 20_000 });
  return eventOf(page, 'crashed');
}

/** Open Day 1 with the frame log and the event spy in place. */
async function ride(page) {
  const problems = await openGame(page);
  await startCourse(page);
  await spyEvents(page);
  await logFrames(page);
  return problems;
}

/** Land an arrow `dx` px from a target's center and wait until the ride has run past the hit. */
async function hit(page, dx) {
  await makeInvulnerable(page);
  await hitStillTarget(page, dx);
  await page.waitForFunction(() => window.__events.some((e) => e.type === 'targetHit'));
  const event = await eventOf(page, 'targetHit');
  await page.waitForFunction((t) => window.__GAME__.scene.getScene('Course').engine.tick > t + 10, event.tick);
  return event;
}

test('a crash shakes the course camera and not the HUD', async ({ page }) => {
  test.slow();
  const problems = await ride(page);
  await crash(page);
  const log = await frames(page);
  expect(log.some((f) => f.shaking)).toBe(true);
  expect(log.some((f) => f.hudShaking)).toBe(false);
  expect(problems).toEqual([]);
});

test('a dead-center hit holds the ticks, then the ride carries on from the same tick', async ({ page }) => {
  const problems = await ride(page);
  const event = await hit(page, 0);
  expect(event.deadCenter).toBe(true);
  const held = (await frames(page)).filter((f) => f.holding);
  expect(held.length).toBeGreaterThan(0);
  // Every frame drawn during the hold shows the tick right after the hit's (events carry the tick
  // they happened on): no tick ran and none was skipped.
  for (const f of held) expect(f.tick).toBe(event.tick + 1);
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('Course').hitStop.holding())).toBe(false);
  expect(problems).toEqual([]);
});

test('an off-center hit does not hold', async ({ page }) => {
  const problems = await ride(page);
  const event = await hit(page, 5);
  expect(event.deadCenter).toBe(false);
  expect((await frames(page)).some((f) => f.holding)).toBe(false);
  expect(problems).toEqual([]);
});

test('with reduced motion there is no shake and no hold, until the setting is turned off', async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = await ride(page);
  const event = await hit(page, 0);
  expect(event.deadCenter).toBe(true);
  await crash(page);
  let log = await frames(page);
  expect(log.some((f) => f.holding)).toBe(false);
  expect(log.some((f) => f.shaking)).toBe(false);
  // The impact effect still plays.
  expect(
    await page.evaluate(() => window.__GAME__.scene.getScene('Course').view.fx.played.map((p) => p.key)),
  ).toContain('fx_bullseye');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    window.__events = [];
    window.__frames = [];
  });
  await crash(page);
  log = await frames(page);
  expect(log.some((f) => f.shaking)).toBe(true);
  expect(problems).toEqual([]);
});

test('a ride held by hit-stops replays to the same state from its recorded inputs', async ({ page }) => {
  // Holds come only from the view, so a ride with holds is still recordable: start a few by hand on
  // an untouched ride while it is steered, and the inputs still replay to the same state.
  const problems = await openGame(page);
  await startCourse(page);
  await page.keyboard.down('ArrowLeft');
  for (let i = 0; i < 3; i += 1) {
    await page.evaluate(() => window.__GAME__.scene.getScene('Course').hitStop.start(150));
    await page.waitForFunction(() => !window.__GAME__.scene.getScene('Course').hitStop.holding());
  }
  await page.keyboard.up('ArrowLeft');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.tick > 120);
  const verdict = await page.evaluate(async () => {
    const scene = window.__GAME__.scene.getScene('Course');
    scene.scene.pause();
    const { playRide } = await import('/src/core/replay.js');
    const { startDay } = await import('/src/core/tournament.js');
    const { state } = playRide(startDay(scene.tournament), scene.inputs);
    return { edited: scene.edited, same: JSON.stringify(state) === JSON.stringify(scene.engine) };
  });
  expect(verdict).toEqual({ edited: false, same: true });
  expect(problems).toEqual([]);
});
