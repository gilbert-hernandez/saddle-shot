import { expect, test } from '@playwright/test';
import {
  loadAimHelpers,
  makeInvulnerable,
  nextTarget,
  openGame,
  rideTo,
  shootAt,
  spyEvents,
  startDay,
  startRange,
  steerTo,
  waitFrames,
} from './support.js';

// SS-17 in the browser: course object strips animate, mirror and stop at the finish, and impact
// effects play from engine events. Placeholder strips have the declared frame count, so this holds
// with or without the art.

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
      col: object.col,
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

/** Day 3 on SEED, with the rider protected so the tests can move it around. */
async function day3(page) {
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startDay(page, 3);
  await makeInvulnerable(page);
  return problems;
}

test('characters loop their strips, and a pig running right-to-left is mirrored', async ({ page }) => {
  const problems = await day3(page);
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
  expect(problems).toEqual([]);
});

test("a swinging target's frame follows its swing", async ({ page }) => {
  const problems = await day3(page);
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
  expect(problems).toEqual([]);
});

test('heralds face the trail from either verge', async ({ page }) => {
  const problems = await day3(page);
  const heralds = (await objects(page)).filter((o) => o.kind === 'herald');
  expect(heralds.some((h) => h.col < 5)).toBe(true);
  for (const h of heralds) expect(h.flipX, `herald at col ${h.col}, row ${h.row}`).toBe(h.col < 5);
  expect(problems).toEqual([]);
});

test('looping strips stop once the run is finished', async ({ page }) => {
  const problems = await day3(page);
  await rideTo(page, 59, 4);
  await waitFrames(page, 2);
  await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    scene.engine = { ...scene.engine, finished: true };
    scene.edited = true;
    // Already settled, so the end timer never starts and the course stays up while this test reads it.
    scene.outcome = 'finished';
  });
  await waitFrames(page, 2);
  const before = (await objects(page)).filter((o) => o.kind === 'spectator' && o.visible);
  expect(before.length).toBeGreaterThan(0);
  expect(before.every((o) => !o.playing)).toBe(true);
  await waitFrames(page, 20);
  const after = (await objects(page)).filter((o) => o.kind === 'spectator' && o.visible);
  expect(after.map((o) => o.frame)).toEqual(before.map((o) => o.frame));
  expect(problems).toEqual([]);
});

// Impact effects (SS-17).

/** Effects started so far, oldest first: {key, x, y} or {key, target}. */
const played = (page) => page.evaluate(() => window.__GAME__.scene.getScene('Course').view.fx.played);

/** Which effects are playing now, by key. */
const playing = (page) =>
  page.evaluate(() => {
    const { pools } = window.__GAME__.scene.getScene('Course').view.fx;
    return Object.fromEntries(
      Object.entries(pools).map(([key, pool]) => [
        key,
        pool.filter((f) => f.sprite.visible && f.sprite.anims.isPlaying).length,
      ]),
    );
  });

/**
 * Land an arrow on the first still target ahead `dx` px right of its center, on the next tick.
 * @returns {Promise<{x: number, y: number}>} the landing spot in world px
 */
function hitStillTarget(page, dx) {
  return page.evaluate(async (offset) => {
    const { targetCenter } = await import('/src/core/targets.js');
    const scene = window.__GAME__.scene.getScene('Course');
    const { engine, course } = scene;
    const target = course.objects.find(
      (o) => o.kind === 'targetLarge' && o.row * 32 * 256 > engine.world.distance + 2 * 32 * 256,
    );
    const c = targetCenter(target);
    const toX = c.x + offset * 256;
    const arrow = {
      side: 1,
      fromX: engine.rider.x,
      fromY: c.y,
      toX,
      toY: c.y,
      age: 0,
      flight: 1,
      pace: 'trot',
      crowd: 1,
    };
    scene.engine = { ...engine, arrows: [...engine.arrows, arrow] };
    scene.edited = true;
    return { x: toX / 256, y: -c.y / 256 };
  }, dx);
}

test('an off-center hit puffs straw at the landing spot, a dead-center hit flashes instead', async ({ page }) => {
  const problems = await day3(page);
  await rideTo(page, 47, 6);
  await waitFrames(page, 2);
  const spot = await hitStillTarget(page, 5);
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').view.fx.played.length > 0);
  // `played` lists every start; checking what is playing now would race a short strip on a busy machine.
  expect(await played(page)).toEqual([{ key: 'fx_hit', ...spot }]);

  await waitFrames(page, 30);
  const center = await hitStillTarget(page, 0);
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').view.fx.played.length > 1);
  expect((await played(page))[1]).toEqual({ key: 'fx_bullseye', ...center });
  expect(await played(page)).toHaveLength(2);
  // Each plays once and is gone.
  await waitFrames(page, 60);
  expect(await playing(page)).toMatchObject({ fx_hit: 0, fx_bullseye: 0 });
  expect(problems).toEqual([]);
});

test('riding onto mud splashes at the rider', async ({ page }) => {
  const problems = await day3(page);
  const mud = await page.evaluate(() =>
    window.__GAME__.scene.getScene('Course').course.objects.find((o) => o.kind === 'mud'),
  );
  await rideTo(page, mud.row, 3);
  await steerTo(page, (mud.col * 32 + 16) * 256);
  await page.waitForFunction(() =>
    window.__GAME__.scene.getScene('Course').view.fx.played.some((p) => p.key === 'fx_splash'),
  );
  const splash = (await played(page)).find((p) => p.key === 'fx_splash');
  expect(Math.abs(splash.x - (mud.col * 32 + 16))).toBeLessThanOrEqual(16);
  expect(problems).toEqual([]);
});

test("effects follow the ride's events one for one, so a replay shows the same effects", async ({ page }) => {
  // Replays already give the same events (run-records tests); effects come only from events.
  test.setTimeout(90_000);
  const problems = await day3(page);
  await spyEvents(page);
  await loadAimHelpers(page);
  const mud = await page.evaluate(() =>
    window.__GAME__.scene.getScene('Course').course.objects.find((o) => o.kind === 'mud'),
  );
  await rideTo(page, mud.row, 6);
  await steerTo(page, (mud.col * 32 + 16) * 256);
  // Shoot what comes until a target is hit, riding over the mud on the way.
  const more = () =>
    page.evaluate(() => {
      const { targetsHit, quiver } = window.__GAME__.scene.getScene('Course').engine;
      return targetsHit.length === 0 && quiver > 0;
    });
  for (let tries = 0; tries < 60 && (await more()); tries += 1) {
    const next = await nextTarget(page);
    if (next) await shootAt(page, next.side);
    else await waitFrames(page, 5);
  }
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.arrows.length === 0);
  await waitFrames(page, 2);
  const { fromEvents, shown } = await page.evaluate(() => ({
    fromEvents: window.__events
      .filter((e) => e.type === 'targetHit' || e.type === 'enteredMud')
      .map((e) => (e.type === 'enteredMud' ? 'fx_splash' : e.deadCenter ? 'fx_bullseye' : 'fx_hit')),
    shown: window.__GAME__.scene.getScene('Course').view.fx.played.map((p) => p.key),
  }));
  expect(shown).toContain('fx_splash');
  expect(shown.filter((k) => k !== 'fx_splash').length).toBeGreaterThanOrEqual(1);
  expect(shown).toEqual(fromEvents);
  expect(problems).toEqual([]);
});

// The ground: scenery and tile variants (SS-17).

/** Each ground row slot in view: its course row and every column's texture and frame. */
const groundRows = (page, ride = 'Course') =>
  page.evaluate((k) => {
    const { ground } = window.__GAME__.scene.getScene(k).view;
    return ground.rows
      .filter((r) => r.top !== null)
      .map((r) => ({
        row: -r.top / 32 - 1,
        // A single-frame image's only frame is __BASE, which tileAt calls 0.
        tiles: r.images.map((image) => ({
          key: image.texture.key,
          frame: image.frame.name === '__BASE' ? 0 : Number(image.frame.name),
        })),
        flips: r.images.map((image) => image.flipX),
        expected: r.images.map((_, col) => ground.tileAt(col, -r.top / 32 - 1)),
      }));
  }, ride);

test("the outer verges show the day's scenery, and every tile its own variant", async ({ page }) => {
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startDay(page, 1);
  let rows = await groundRows(page);
  expect(rows.length).toBeGreaterThan(10);
  for (const { row, tiles, expected } of rows) {
    expect(tiles, `row ${row}`).toEqual(expected);
    expect(tiles.map((t) => t.key)).toEqual([
      'tile_grass',
      'tile_lists',
      'tile_grass',
      'tile_verge_left',
      'tile_trail',
      'tile_trail',
      'tile_trail',
      'tile_verge_right',
      'tile_grass',
      'tile_lists',
      'tile_grass',
    ]);
  }
  // A screen of trail mixes its variants.
  const trailFrames = new Set(rows.flatMap((r) => r.tiles.filter((t) => t.key === 'tile_trail').map((t) => t.frame)));
  expect(trailFrames.size).toBeGreaterThan(1);

  // Rows that scroll in get their own tiles too.
  await rideTo(page, 40, 2);
  await waitFrames(page, 3);
  rows = await groundRows(page);
  for (const { row, tiles, expected } of rows) expect(tiles, `row ${row}`).toEqual(expected);
  expect(Math.max(...rows.map((r) => r.row))).toBeGreaterThan(40);

  // The castle wall stands at the edge of the screen on both sides, mirrored on the right.
  await startDay(page, 5);
  rows = await groundRows(page);
  for (const { row, tiles, flips } of rows) {
    expect([tiles[0], tiles[10]], `row ${row}`).toEqual([
      { key: 'tile_castle', frame: 2 },
      { key: 'tile_castle', frame: 2 },
    ]);
    expect([0, 1].includes(tiles[1].frame) && [0, 1].includes(tiles[9].frame), `row ${row}`).toBe(true);
    expect(flips.map((f, col) => (f ? col : -1)).filter((c) => c >= 0)).toEqual([10]);
  }
  expect(problems).toEqual([]);
});

test('a Bonus Range shows the scenery of the day it follows', async ({ page }) => {
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startRange(page, 3);
  const rows = await groundRows(page, 'BonusRange');
  expect(rows.every((r) => r.tiles[0].key === 'tile_village' && r.tiles[10].key === 'tile_village')).toBe(true);
  expect(problems).toEqual([]);
});

test('the shadow stays on the ground while the rider jumps', async ({ page }) => {
  const problems = await day3(page);
  const look = () =>
    page.evaluate(() => {
      const { rider } = window.__GAME__.scene.getScene('Course').view;
      return {
        air: window.__GAME__.scene.getScene('Course').engine.rider.air,
        riderY: rider.sprite.y,
        riderScale: rider.sprite.scaleX,
        shadowY: rider.shadow.y,
        shadowScale: rider.shadow.scaleX,
        shadowShown: rider.shadow.visible,
        shadowKey: rider.shadow.texture.key,
      };
    });
  const ground = await look();
  expect(ground).toMatchObject({ air: 0, shadowScale: 1, shadowKey: 'rider_archer_shadow' });
  expect(ground.shadowY - ground.riderY).toBe(2);

  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.rider.height > 8 * 256);
  const air = await look();
  expect(air.riderY).toBeLessThan(air.shadowY - 2);
  expect(air.riderScale).toBeGreaterThan(1);
  expect(air.shadowScale).toBe(1);
  expect(problems).toEqual([]);
});
