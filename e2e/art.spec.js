import { expect, test } from '@playwright/test';
import { makeInvulnerable, openGame, rideTo, startDay, waitFrames } from './support.js';

// SS-17 in the browser: course object strips animate, mirror and stop at the finish. Placeholder
// strips have the declared frame count, so this holds with or without the art.

/**
 * Day 3 on this seed: a swinging target at row 24, spectators at rows 47 and 59, a pig running
 * right-to-left at row 70 and one left-to-right at row 77, a squire at row 128.
 */
const SEED = 123;

/** Every course object's sprite state, read between frames. */
const objects = (page) =>
  page.evaluate(() =>
    window.__GAME__.scene.getScene('Course').view.objects.items.map(({ image, object }) => ({
      kind: object.kind,
      row: object.row,
      dir: object.dir ?? 1,
      phase: object.phase ?? 0,
      frame: Number(image.frame.name),
      flipX: image.flipX,
      visible: image.visible,
      playing: image.anims.isPlaying,
    })),
  );

/** Frames each matching object showed over `samples` reads `everyFrames` frames apart. */
async function framesSeen(page, match, samples = 12, everyFrames = 5) {
  const seen = new Map();
  for (let i = 0; i < samples; i += 1) {
    for (const o of (await objects(page)).filter(match)) {
      const key = `${o.kind}@${o.row}`;
      if (!seen.has(key)) seen.set(key, new Set());
      seen.get(key).add(o.frame);
    }
    await waitFrames(page, everyFrames);
  }
  return seen;
}

test.beforeEach(async ({ page }) => {
  await openGame(page, `/?seed=${SEED}`);
  await startDay(page, 3);
  await makeInvulnerable(page);
});

test('characters loop their strips, and a pig running right-to-left is mirrored', async ({ page }) => {
  await rideTo(page, 70, 4);
  await waitFrames(page, 2);
  const seen = await framesSeen(page, (o) => ['pig', 'spectator'].includes(o.kind) && o.visible);
  expect(seen.size).toBeGreaterThan(0);
  for (const [key, frames] of seen) expect(frames.size, key).toBeGreaterThan(1);

  const pigs = (await objects(page)).filter((o) => o.kind === 'pig');
  expect(pigs.find((o) => o.row === 70)).toMatchObject({ dir: -1, flipX: true });
  expect(pigs.find((o) => o.row === 77)).toMatchObject({ dir: 1, flipX: false });
  // Still objects are never mirrored.
  expect((await objects(page)).filter((o) => o.kind === 'squire').every((o) => !o.flipX)).toBe(true);
});

test("a swinging target's frame follows its swing", async ({ page }) => {
  await rideTo(page, 24, 4);
  await waitFrames(page, 2);
  const read = () =>
    page.evaluate(async () => {
      const { swingFrame } = await import('/src/view/ObjectsView.js');
      const scene = window.__GAME__.scene.getScene('Course');
      const item = scene.view.objects.items.find((i) => i.object.kind === 'targetSwing' && i.image.visible);
      const frames = item.image.texture.frameTotal - 1;
      return {
        tick: scene.engine.tick,
        frame: Number(item.image.frame.name),
        expected: swingFrame(scene.engine.tick, item.object.phase ?? 0, frames),
      };
    });
  const frames = new Set();
  for (let i = 0; i < 20; i += 1) {
    const r = await read();
    expect(r.frame, `tick ${r.tick}`).toBe(r.expected);
    frames.add(r.frame);
    await waitFrames(page, 4);
  }
  expect(frames.size).toBeGreaterThan(1);
});

test('looping strips stop once the run is finished', async ({ page }) => {
  await rideTo(page, 59, 4);
  await waitFrames(page, 2);
  await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    scene.engine = { ...scene.engine, finished: true };
    scene.edited = true;
  });
  await waitFrames(page, 2);
  const before = (await objects(page)).filter((o) => o.kind === 'spectator' && o.visible);
  expect(before.length).toBeGreaterThan(0);
  expect(before.every((o) => !o.playing)).toBe(true);
  await waitFrames(page, 20);
  const after = (await objects(page)).filter((o) => o.kind === 'spectator' && o.visible);
  expect(after.map((o) => o.frame)).toEqual(before.map((o) => o.frame));
});
