// Shared browser-test helpers. Wait on game state, never on wall-clock time.
// SS-14: every helper that writes a ride's engine state marks the ride `edited`, so the run is not
// recordable, exactly as a dev key does.

/**
 * Keep the browser's own focus changes from reaching Phaser, since a headless page can lose focus
 * at any time (and a later ticket makes a focus loss open Pause). Blurs a test sends itself
 * (untrusted) still get through.
 */
export function ignoreWindowBlur(page) {
  return page.addInitScript(() => {
    window.addEventListener('blur', (e) => e.isTrusted && e.stopImmediatePropagation(), true);
  });
}

/** The window loses focus, as when another app comes to the front. */
export function blurWindow(page) {
  return page.evaluate(() => window.dispatchEvent(new FocusEvent('blur')));
}

/** The window gets focus back (SS-15: the game is no longer away, so new rides don't open paused). */
export function focusWindow(page) {
  return page.evaluate(() => window.dispatchEvent(new FocusEvent('focus')));
}

/** Wait until a scene is active. */
export function waitForScene(page, key) {
  return page.waitForFunction((k) => window.__GAME__?.scene.isActive(k), key);
}

/** Wait until the game loop has run `n` more frames. */
export async function waitFrames(page, n = 5) {
  const from = await page.evaluate(() => window.__GAME__.loop.frame);
  await page.waitForFunction((until) => window.__GAME__.loop.frame >= until, from + n);
}

/**
 * Open the game and wait for Title. Returns the list that collects console and page errors.
 * @param {import('@playwright/test').Page} page
 * @param {string} [path] e.g. '/?seed=2026' to ride a known course (dev builds)
 */
export async function openGame(page, path = '/') {
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  await ignoreWindowBlur(page);
  await page.goto(path);
  await waitForScene(page, 'Title');
  await waitFrames(page);
  return problems;
}

/**
 * Click a Button stored on a scene, through real mouse input. The button's world position is turned
 * into a screen position with the scene camera's scroll (a Bonus Range's intro card sits in a scrolled
 * scene, SS-13).
 */
export async function clickButton(page, sceneKey, name) {
  const box = await page.locator('#game canvas').boundingBox();
  const at = await page.evaluate(
    ([k, n]) => {
      const scene = window.__GAME__.scene.getScene(k);
      const button = scene[n];
      const { scrollX, scrollY } = scene.cameras.main;
      return { x: button.x - scrollX, y: button.y - scrollY, width: window.__GAME__.scale.gameSize.width };
    },
    [sceneKey, name],
  );
  const scale = box.width / at.width;
  await page.mouse.move(box.x + at.x * scale, box.y + at.y * scale);
  await waitFrames(page, 2);
  await page.mouse.down();
  await waitFrames(page, 2);
  await page.mouse.up();
}

/** From Title, go through the Day 1 intro into the course, with the HUD up. */
export async function startCourse(page) {
  await page.keyboard.press('Enter');
  await waitForScene(page, 'CourseIntro');
  await waitFrames(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await waitFrames(page);
}

/** Open Pause with Esc and wait until it accepts input. */
export async function openPause(page) {
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => {
    const { scene } = window.__GAME__;
    return scene.isActive('Pause') && scene.getScene('Pause').ready;
  });
}

/**
 * Make a ride scene's rider (the Course's by default, or 'BonusRange') invulnerable for the rest of
 * the test, so tests about steering and pace aren't interrupted by a crash on the random course.
 */
export function makeInvulnerable(page, ride = 'Course') {
  return page.evaluate((k) => {
    const scene = window.__GAME__.scene.getScene(k);
    scene.engine = { ...scene.engine, rider: { ...scene.engine.rider, safe: 1_000_000 } };
    scene.edited = true; // the run is no longer recordable (SS-14)
  }, ride);
}

/**
 * Steer a ride scene's rider (the Course's by default) until it is within 8 px of `x` (sub-px), then
 * let go. Letting go that close coasts to a stop well inside a 32 px lane.
 */
export async function steerTo(page, x, ride = 'Course') {
  const riderX = () => page.evaluate((k) => window.__GAME__.scene.getScene(k).engine.rider.x, ride);
  const start = await riderX();
  if (Math.abs(start - x) <= 8 * 256) return;
  const key = x < start ? 'a' : 'd';
  await page.keyboard.down(key);
  await page.waitForFunction(
    ([to, k]) => Math.abs(window.__GAME__.scene.getScene(k).engine.rider.x - to) <= 8 * 256,
    /** @type {[number, string]} */ ([x, ride]),
  );
  await page.keyboard.up(key);
}

/**
 * Set the Course scene's crowd state (SS-10), e.g. one short of a full meter.
 * @param {import('@playwright/test').Page} page
 * @param {{meter: number, volley?: boolean, peak?: number}} crowd
 */
export function setCrowd(page, { meter, volley = false, peak = 1 }) {
  return page.evaluate(
    (crowd) => {
      const scene = window.__GAME__.scene.getScene('Course');
      scene.engine = { ...scene.engine, crowd };
      scene.edited = true; // the run is no longer recordable (SS-14)
    },
    { meter, volley, peak },
  );
}

/**
 * From Title, go through Day `day`'s intro into its course, with the HUD up (SS-11). The scene makes
 * a tournament placed at that day (SS-12), optionally with carried horseshoes and run score.
 * @param {import('@playwright/test').Page} page
 * @param {number} day
 * @param {{horseshoes?: number, score?: number}} [carried]
 */
export async function startDay(page, day, carried = {}) {
  await page.evaluate(
    ([d, c]) => window.__GAME__.scene.getScene('Title').scene.start('CourseIntro', { day: d, ...c }),
    /** @type {[number, {horseshoes?: number, score?: number}]} */ ([day, carried]),
  );
  // The intro moves on by itself after a moment, which a busy machine can take, so it may be gone.
  await page.waitForFunction(() => ['CourseIntro', 'UI'].some((k) => window.__GAME__.scene.isActive(k)));
  if (await page.evaluate(() => window.__GAME__.scene.isActive('CourseIntro'))) await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await waitFrames(page);
}

/**
 * Open Day `day`'s Bonus Range straight from Title (SS-13), optionally with carried horseshoes and run
 * score, and press START (Enter) so it runs with the HUD up.
 * @param {import('@playwright/test').Page} page
 * @param {number} day
 * @param {{horseshoes?: number, score?: number}} [carried]
 */
export async function startRange(page, day, carried = {}) {
  await page.evaluate(
    ([d, c]) => window.__GAME__.scene.getScene('Title').scene.start('BonusRange', { day: d, stage: 'range', ...c }),
    /** @type {[number, {horseshoes?: number, score?: number}]} */ ([day, carried]),
  );
  await waitForScene(page, 'BonusRange');
  await waitFrames(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await waitFrames(page);
}

/**
 * Move the Course scene's rider to `rows` rows short of `row`, keeping everything else.
 * @param {import('@playwright/test').Page} page
 * @param {number} row
 * @param {number} rows
 */
export function rideTo(page, row, rows) {
  return page.evaluate(
    ([r, n]) => {
      const scene = window.__GAME__.scene.getScene('Course');
      const distance = (r - n) * 32 * 256;
      scene.engine = { ...scene.engine, world: { ...scene.engine.world, distance } };
      scene.edited = true; // the run is no longer recordable (SS-14)
    },
    [row, rows],
  );
}

// Aiming with real keys (SS-9; shared with the full-flow test in SS-15).

/** Put the engine helpers the shooting loop needs on window. */
export function loadAimHelpers(page) {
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
 * The next target 3 to 8 rows ahead on a ride (the Course, or 'BonusRange') that hasn't been hit or
 * missed: its key and which side it's on. Null when there is none, or once the ride has ended.
 */
export function nextTarget(page, ride = 'Course') {
  return page.evaluate((k) => {
    const { targetCenter, tileKey } = /** @type {any} */ (window).__aim;
    const scene = window.__GAME__.scene.getScene(k);
    const s = scene.engine;
    if (!window.__GAME__.scene.isActive(k) || s.finished || s.over) return null;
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
  }, ride);
}

/**
 * Hold J or K until the aim lands on a target (or the draw runs long, or the ride ends), then let
 * go: the same release the aim marker shows a player.
 */
export async function shootAt(page, side, ride = 'Course') {
  const key = side < 0 ? 'j' : 'k';
  await page.keyboard.down(key);
  await page.waitForFunction((k) => {
    const { aimFor, targetAt } = /** @type {any} */ (window).__aim;
    if (!window.__GAME__.scene.isActive(k)) return true;
    const scene = window.__GAME__.scene.getScene(k);
    const { bow, rider, world, finished, over } = scene.engine;
    if (finished || over) return true;
    if (bow.side === 0) return false;
    if (bow.draw > 80) return true;
    const aim = aimFor({ side: bow.side, x: rider.x, y: world.distance, speed: rider.speed, draw: bow.draw });
    // Where moving targets will be when the arrow lands (SS-11).
    const landing = { tick: scene.engine.tick + aim.flight, distance: world.distance + rider.speed * aim.flight };
    return bow.draw >= 6 && targetAt(scene.course.objects, aim.x, aim.y, landing) !== null;
  }, ride);
  await page.keyboard.up(key);
  await waitFrames(page, 2);
}
