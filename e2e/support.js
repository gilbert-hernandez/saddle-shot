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
 * Where a game object stored on a scene is on the page: its position through the first camera that
 * draws it (its viewport offset and scroll; a Bonus Range's card has its own camera, SS-16).
 * @returns {Promise<{x: number, y: number}>}
 */
export async function pagePoint(page, sceneKey, name) {
  const box = await page.locator('#game canvas').boundingBox();
  const at = await page.evaluate(
    ([k, n]) => {
      const scene = window.__GAME__.scene.getScene(k);
      const object = scene[n];
      const camera = scene.cameras.cameras.find((c) => (object.cameraFilter & c.id) === 0) ?? scene.cameras.main;
      return {
        x: camera.x + object.x - camera.scrollX,
        y: camera.y + object.y - camera.scrollY,
        width: window.__GAME__.scale.gameSize.width,
      };
    },
    [sceneKey, name],
  );
  const scale = box.width / at.width;
  return { x: box.x + at.x * scale, y: box.y + at.y * scale };
}

/** Click a Button stored on a scene, through real mouse input. */
export async function clickButton(page, sceneKey, name) {
  const at = await pagePoint(page, sceneKey, name);
  await page.mouse.move(at.x, at.y);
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
 * go: the same release the aim marker shows a player. The release is decided on every engine tick,
 * inside the page, as the ride reads its input for that tick, so slow frames can't carry the draw past
 * the target. It only lets go of the key, so the ride's inputs stay recorded and replayable.
 */
export async function shootAt(page, side, ride = 'Course') {
  const key = side < 0 ? 'j' : 'k';
  await page.evaluate(
    ([k, code]) => {
      const { aimFor, targetAt } = /** @type {any} */ (window).__aim;
      const scene = window.__GAME__.scene.getScene(k);
      const input = scene.keyboard;
      const shot = { released: false };
      /** @type {any} */ (window).__shot = shot;
      const letGo = () => {
        const { bow, rider, world, finished, over } = scene.engine;
        if (finished || over) return true;
        if (bow.side === 0) return false;
        if (bow.draw > 80) return true;
        const aim = aimFor({ side: bow.side, x: rider.x, y: world.distance, speed: rider.speed, draw: bow.draw });
        // Where moving targets will be when the arrow lands (SS-11).
        const landing = { tick: scene.engine.tick + aim.flight, distance: world.distance + rider.speed * aim.flight };
        return bow.draw >= 6 && targetAt(scene.course.objects, aim.x, aim.y, landing) !== null;
      };
      // For this shot only: before each tick's mask, let go of the draw key once the aim is right.
      input.mask = () => {
        if (letGo()) {
          input.release(code);
          shot.released = true;
          delete input.mask;
        }
        return Object.getPrototypeOf(input).mask.call(input);
      };
    },
    /** @type {[string, string]} */ ([ride, side < 0 ? 'KeyJ' : 'KeyK']),
  );
  await page.keyboard.down(key);
  await page.waitForFunction(
    (k) => /** @type {any} */ (window).__shot.released || !window.__GAME__.scene.isActive(k),
    ride,
  );
  await page.keyboard.up(key);
  // A ride that ended before the release keeps no hook.
  await page.evaluate((k) => delete window.__GAME__.scene.getScene(k).keyboard.mask, ride);
  await waitFrames(page, 2);
}

// SS-16: touch. Touches go through the Chrome DevTools protocol as real touch events, so several
// fingers can be down at once (Playwright's touchscreen only taps). Positions are in game pixels.

/** @type {WeakMap<import('@playwright/test').Page, {client: import('@playwright/test').CDPSession, points: Map<number, {x: number, y: number}>}>} */
const touchStates = new WeakMap();

async function touchState(page) {
  let state = touchStates.get(page);
  if (!state) {
    state = { client: await page.context().newCDPSession(page), points: new Map() };
    touchStates.set(page, state);
  }
  return state;
}

/** A game position (in the screen's game pixels) as a page position. */
export async function gameToPage(page, x, y) {
  const box = await page.locator('#game canvas').boundingBox();
  const width = await page.evaluate(() => window.__GAME__.scale.gameSize.width);
  const scale = box.width / width;
  return { x: box.x + x * scale, y: box.y + y * scale };
}

const touchPoint = (id, p) => ({ id, x: p.x, y: p.y, radiusX: 4, radiusY: 4, force: 1 });

/** Send every finger now down (a touchStart or touchMove). */
async function sendTouches(page, type) {
  const { client, points } = await touchState(page);
  const touchPoints = [...points].map(([id, p]) => touchPoint(id, p));
  await client.send('Input.dispatchTouchEvent', { type, touchPoints });
}

/** Put finger `id` down at a game position. */
export async function touchDown(page, id, x, y) {
  const { points } = await touchState(page);
  points.set(id, await gameToPage(page, x, y));
  await sendTouches(page, 'touchStart');
  await waitFrames(page, 2);
}

/** Move finger `id` to a game position. */
export async function touchMove(page, id, x, y) {
  const { points } = await touchState(page);
  points.set(id, await gameToPage(page, x, y));
  await sendTouches(page, 'touchMove');
  await waitFrames(page, 2);
}

/** Lift finger `id`; the others stay down. (Chrome lifts exactly the points a touchEnd lists.) */
export async function touchUp(page, id) {
  const { client, points } = await touchState(page);
  const at = points.get(id);
  if (!at) return;
  points.delete(id);
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [touchPoint(id, at)] });
  await waitFrames(page, 2);
}

/** Tap a game position with one finger. */
export async function tap(page, x, y) {
  await touchDown(page, 99, x, y);
  await touchUp(page, 99);
}

/** Tap a Button (or other object) stored on a scene. */
export async function tapButton(page, sceneKey, name) {
  const at = await pagePoint(page, sceneKey, name);
  const { points } = await touchState(page);
  points.set(99, at);
  await sendTouches(page, 'touchStart');
  await waitFrames(page, 2);
  await touchUp(page, 99);
}

/** The touch controls' positions on the screen in use. */
export function touchLayout(page) {
  return page.evaluate(() => window.__GAME__.scene.getScene('UI').touch.layout.touch);
}

/** The game's size now. */
export function gameSize(page) {
  return page.evaluate(() => {
    const { width, height } = window.__GAME__.scale.gameSize;
    return { width, height };
  });
}

/** Turn the window a quarter turn (swap its width and height) and wait for the game to switch. */
export async function rotate(page) {
  const { width, height } = page.viewportSize();
  const before = await gameSize(page);
  await page.setViewportSize({ width: height, height: width });
  await page.waitForFunction((w) => window.__GAME__.scale.gameSize.width !== w, before.width);
  await waitFrames(page);
}

/** From Title, tap START, then tap the course intro, into the course with the HUD up. */
export async function startCourseByTouch(page) {
  await tapButton(page, 'Title', 'startButton');
  await waitForScene(page, 'CourseIntro');
  await waitFrames(page);
  const { width, height } = await gameSize(page);
  await tap(page, width / 2, height / 2);
  await waitForScene(page, 'UI');
  await waitFrames(page);
}

/** Collect a ride's engine events in `window.__events` (view-side only, so the ride stays recordable). */
export function spyEvents(page, ride = 'Course') {
  return page.evaluate((k) => {
    window.__events = [];
    window.__GAME__.scene.getScene(k).pieces.push({ update() {}, onEvent: (e) => window.__events.push(e) });
  }, ride);
}

// Placed hits (SS-17, shared with the juice tests in SS-18): the run is no longer recordable.

/**
 * Land an arrow on the Course's first still target ahead (2+ rows ahead) `dx` px right of its center, on the next tick.
 * @returns {Promise<{x: number, y: number}>} the landing spot in world px
 */
export function hitStillTarget(page, dx) {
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
