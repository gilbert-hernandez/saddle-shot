import { expect, test } from '@playwright/test';
import {
  clickButton,
  loadAimHelpers,
  makeInvulnerable,
  nextTarget,
  openGame,
  startCourse,
  shootAt,
  startDay,
  steerTo,
  waitForScene,
  waitFrames,
} from './support.js';

// SS-9: a whole Day 1 course on a fixed seed, from Title through its Bonus Range (ridden, SS-13) and
// the Tally into Day 2 with the run carried over (SS-12), plus losing the last horseshoe on Day 2 and
// playing again. Waits
// on game state, never on wall-clock time.

// Day 1 on this seed: 210 rows, 42 targets, and a hay bale in the left lane at row 12.
const SEED = 2026;

const isActive = (page, key) => page.evaluate((k) => window.__GAME__.scene.isActive(k), key);
const text = (page, sceneKey, name) =>
  page.evaluate(([k, n]) => window.__GAME__.scene.getScene(k)[n].text, [sceneKey, name]);

test('a scripted clean Day 1 run and its Bonus Range carry their points and a new horseshoe into Day 2', async ({
  page,
}) => {
  // About 40 s of game time at Gallop plus an 18 s range, which run slower than real time when the
  // suite is busy.
  test.setTimeout(240_000);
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
  // Day 1's Bonus Range (SS-13): START, spur to Canter to beat the clock, shoot what comes.
  await waitFrames(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await makeInvulnerable(page, 'BonusRange');
  await page.keyboard.press('w');
  while (await isActive(page, 'BonusRange')) {
    const next = await nextTarget(page, 'BonusRange');
    if (next) await shootAt(page, next.side, 'BonusRange');
    else await waitFrames(page, 5);
  }
  await waitForScene(page, 'Tally');
  const range = await page.evaluate(() => window.__GAME__.scene.getScene('BonusRange').engine);
  expect(range.finished).toBe(true);
  expect(range.horseshoes).toBe(4);
  expect(range.score).toBeGreaterThan(0);
  const points = range.score + 200;
  const run = final.score + points;
  const lines = await page.evaluate(() => window.__GAME__.scene.getScene('Tally').lineTexts.map((t) => t.text));
  expect(lines).toEqual([
    `DAY SCORE ${final.score}`,
    'CLEAN COURSE +1 HORSESHOE',
    `BONUS RANGE ${points}`,
    'RANGE FINISH +200',
    `RUN SCORE ${run}`,
  ]);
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
    runScore: run,
    icons: 4,
    scoreText: `SCORE ${run}`,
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
    scene.edited = true;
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
  // SS-15: the breakdown follows the tournament's day records. This run was placed at Day 2 with 140
  // carried, so its one row is Day 2's.
  const end = await page.evaluate(() => {
    const scene = window.__GAME__.scene.getScene('GameOver');
    return {
      rows: scene.dayTexts.map((t) => t.text),
      summary: scene.summaryTexts.map((t) => t.text),
      days: scene.scene.settings.data.tournament.days.map((d) => [d.day, d.score, d.range?.points ?? '-']),
    };
  });
  expect(end.days).toEqual([[2, 25, '-']]);
  expect(end.rows).toEqual(['DAY  COURSE  RANGE', '2        25      -']);
  expect(end.summary).toEqual(['CLEAN COURSES 0', 'RANGES FINISHED 0']);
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
