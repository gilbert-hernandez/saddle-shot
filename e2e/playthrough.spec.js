import { expect, test } from '@playwright/test';
import {
  clickButton,
  makeInvulnerable,
  openGame,
  startCourse,
  startDay,
  steerTo,
  waitForScene,
  waitFrames,
} from './support.js';

// SS-9: a whole Day 1 course on a fixed seed, from Title through the Bonus Range and Tally into Day 2
// with the run carried over (SS-12), plus losing the last horseshoe on Day 2 and playing again. Waits
// on game state, never on wall-clock time.

// Day 1 on this seed: 210 rows, 42 targets, and a hay bale in the left lane at row 12.
const SEED = 2026;

const isActive = (page, key) => page.evaluate((k) => window.__GAME__.scene.isActive(k), key);
const text = (page, sceneKey, name) =>
  page.evaluate(([k, n]) => window.__GAME__.scene.getScene(k)[n].text, [sceneKey, name]);

/** Put the engine helpers the shooting loop needs on window. */
function loadAimHelpers(page) {
  return page.evaluate(async () => {
    const bow = await import('/src/core/bow.js');
    const targets = await import('/src/core/targets.js');
    const obstacles = await import('/src/core/obstacles.js');
    /** @type {any} */ (window).__aim = {
      aimFor: bow.aimFor,
      targetAt: targets.targetAt,
      targetCenter: targets.targetCenter,
      tileKey: obstacles.tileKey,
    };
  });
}

/**
 * The next target 3 to 8 rows ahead that hasn't been hit or missed: its key and which side it's on.
 * Null when there is none, or once the course has ended.
 */
function nextTarget(page) {
  return page.evaluate(() => {
    const { targetCenter, tileKey } = /** @type {any} */ (window).__aim;
    const scene = window.__GAME__.scene.getScene('Course');
    const s = scene.engine;
    if (!window.__GAME__.scene.isActive('Course') || s.finished || s.over) return null;
    const tile = 32 * 256;
    // Moving targets (SS-11) are placed by the tick and the rider's distance.
    const clock = { tick: s.tick, distance: s.world.distance };
    const found = scene.course.objects.find((o) => {
      if (o.category !== 'target') return false;
      const key = tileKey(o);
      if (s.targetsHit.includes(key) || s.targetsMissed.includes(key)) return false;
      const ahead = targetCenter(o, clock).y - s.world.distance;
      return ahead > 3 * tile && ahead < 8 * tile;
    });
    return found ? { key: tileKey(found), side: targetCenter(found, clock).x < s.rider.x ? -1 : 1 } : null;
  });
}

/**
 * Hold J or K until the aim lands on a target (or the draw runs long, or the course ends), then let
 * go: the same release the aim marker shows a player.
 */
async function shootAt(page, side) {
  const key = side < 0 ? 'j' : 'k';
  await page.keyboard.down(key);
  await page.waitForFunction(() => {
    const { aimFor, targetAt } = /** @type {any} */ (window).__aim;
    if (!window.__GAME__.scene.isActive('Course')) return true;
    const scene = window.__GAME__.scene.getScene('Course');
    const { bow, rider, world, finished, over } = scene.engine;
    if (finished || over) return true;
    if (bow.side === 0) return false;
    if (bow.draw > 80) return true;
    const aim = aimFor({ side: bow.side, x: rider.x, y: world.distance, speed: rider.speed, draw: bow.draw });
    // Where moving targets will be when the arrow lands (SS-11).
    const landing = { tick: scene.engine.tick + aim.flight, distance: world.distance + rider.speed * aim.flight };
    return bow.draw >= 6 && targetAt(scene.course.objects, aim.x, aim.y, landing) !== null;
  });
  await page.keyboard.up(key);
  await waitFrames(page, 2);
}

test('a scripted clean Day 1 run carries its score and a new horseshoe into Day 2', async ({ page }) => {
  // About 40 s of game time at Gallop, which runs slower than real time when the suite is busy.
  test.setTimeout(180_000);
  const problems = await openGame(page, `/?seed=${SEED}`);
  await loadAimHelpers(page);
  await startCourse(page);
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('Course').seed)).toBe(SEED);
  await makeInvulnerable(page);
  await page.keyboard.press('w');
  await page.keyboard.press('w');

  while (await isActive(page, 'Course')) {
    const next = await nextTarget(page);
    if (next) await shootAt(page, next.side);
    else await waitFrames(page, 5);
  }
  await waitForScene(page, 'BonusRange');

  const final = await page.evaluate(() => window.__GAME__.scene.getScene('Course').engine);
  expect(final.finished).toBe(true);
  expect(final.horseshoes).toBe(3);
  expect(final.score).toBeGreaterThan(0);
  expect(final.targetsHit.length + final.targetsMissed.length).toBe(42);
  await waitFrames(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'Tally');
  const lines = await page.evaluate(() => window.__GAME__.scene.getScene('Tally').lineTexts.map((t) => t.text));
  expect(lines).toEqual([`DAY SCORE ${final.score}`, 'CLEAN COURSE +1 HORSESHOE', `RUN SCORE ${final.score}`]);
  await waitFrames(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'CourseIntro');
  await waitFrames(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await waitFrames(page);

  const day2 = await page.evaluate(() => {
    const { engine, seed, tournament } = window.__GAME__.scene.getScene('Course');
    const ui = window.__GAME__.scene.getScene('UI');
    return {
      seed,
      day: engine.day,
      score: engine.score,
      quiver: engine.quiver,
      horseshoes: engine.horseshoes,
      runScore: tournament.score,
      icons: ui.horseshoes.filter((i) => i.visible).length,
      scoreText: ui.scoreText.text,
    };
  });
  expect(day2).toEqual({
    seed: SEED,
    day: 2,
    score: 0,
    quiver: 12,
    horseshoes: 4,
    runScore: final.score,
    icons: 4,
    scoreText: `SCORE ${final.score}`,
  });
  expect(problems).toEqual([]);
});

test('losing the last horseshoe on Day 2 ends on GAME OVER with the run score; PLAY AGAIN starts over', async ({
  page,
}) => {
  test.slow();
  const problems = await openGame(page, `/?seed=${SEED}`);
  await startDay(page, 2, { horseshoes: 1, score: 140 });
  expect(await text(page, 'UI', 'scoreText')).toBe('SCORE 140');
  const obstacle = await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('Course');
    scene.engine = { ...scene.engine, score: 25 };
    // The first still obstacle that crashes a rider on the ground.
    const first = scene.course.objects.find(
      (o) => o.category === 'obstacle' && !['mud', 'chicken', 'pig', 'rival'].includes(o.kind),
    );
    return { kind: first.kind, x: (first.col * 32 + 16) * 256 };
  });
  expect(obstacle.kind).toBeTruthy();
  await steerTo(page, obstacle.x);

  await waitForScene(page, 'GameOver');
  expect(await text(page, 'GameOver', 'headingText')).toBe('GAME OVER');
  expect(await text(page, 'GameOver', 'scoreText')).toBe('SCORE 165');
  for (const key of ['Course', 'UI']) expect(await isActive(page, key)).toBe(false);
  await waitFrames(page);

  await clickButton(page, 'GameOver', 'againButton');
  await waitForScene(page, 'CourseIntro');
  await waitFrames(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await waitFrames(page);
  const fresh = await page.evaluate(() => {
    const { engine, seed, tournament } = window.__GAME__.scene.getScene('Course');
    return { seed, day: engine.day, score: engine.score, horseshoes: engine.horseshoes, runScore: tournament.score };
  });
  expect(fresh).toEqual({ seed: SEED, day: 1, score: 0, horseshoes: 3, runScore: 0 });
  expect(await text(page, 'UI', 'scoreText')).toBe('SCORE 0');
  expect(problems).toEqual([]);
});
