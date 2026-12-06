import { expect, test } from '@playwright/test';
import {
  clickButton,
  hitStillTarget,
  makeInvulnerable,
  openGame,
  openPause,
  spyEvents,
  startCourse,
  waitForScene,
  waitFrames,
} from './support.js';

// SS-19 in the browser. Headless browsers have no audio device, so every check reads the dev-only
// log of sounds the player started (`window.__SOUNDS__`, {key, at}), where `at` is the engine tick
// for ride sounds. Sounds dropped while muted or before the first input never reach the log.

/** @returns {Promise<{key: string, at: number}[]>} */
const sounds = (page) => page.evaluate(() => window.__SOUNDS__);
const keys = async (page) => (await sounds(page)).map((s) => s.key);
const clearSounds = (page) => page.evaluate(() => (window.__SOUNDS__.length = 0));
const event = (page, type) => page.evaluate((t) => window.__events.find((e) => e.type === t) ?? null, type);
const waitEvent = (page, type) =>
  page.waitForFunction((t) => window.__events.some((e) => e.type === t), type, { timeout: 20_000 });
const waitSound = (page, key) =>
  page.waitForFunction((k) => window.__SOUNDS__.some((s) => s.key === k), key, { timeout: 20_000 });

/** Open Day 1 by keyboard (Enter is the first input), with an event spy and a cleared sound log. */
async function ride(page) {
  const problems = await openGame(page);
  await startCourse(page);
  await makeInvulnerable(page);
  await spyEvents(page);
  await clearSounds(page);
  return problems;
}

/** Hold a key for `ticks` engine ticks of the Course. */
async function hold(page, key, ticks) {
  const from = await page.evaluate(() => window.__GAME__.scene.getScene('Course').engine.tick);
  await page.keyboard.down(key);
  await page.waitForFunction((t) => window.__GAME__.scene.getScene('Course').engine.tick >= t, from + ticks);
  await page.keyboard.up(key);
}

test('a ride plays its sounds: hoofbeats, bow, hits, misses, jump and pace', async ({ page }) => {
  test.slow();
  const problems = await ride(page);

  // Hoofbeats at a Trot.
  await waitSound(page, 'hoofTrot');

  // Spur and rein.
  await page.keyboard.press('w');
  await waitSound(page, 'paceUp');
  await page.keyboard.press('s');
  await waitSound(page, 'paceDown');

  // A jump: no hoofbeat between the take-off and the landing.
  await page.keyboard.press('Space');
  await waitEvent(page, 'landed');
  const jumped = await event(page, 'jumped');
  const landed = await event(page, 'landed');
  await waitSound(page, 'land');
  const log = await sounds(page);
  expect(log.find((s) => s.key === 'jump')?.at).toBe(jumped.tick);
  expect(log.find((s) => s.key === 'land')?.at).toBe(landed.tick);
  const inAir = log.filter((s) => s.key.startsWith('hoof') && s.at > jumped.tick && s.at <= landed.tick);
  expect(inAir).toEqual([]);

  // A short draw to the left and a release: the creak, the twang and (most likely) a miss in the grass.
  await hold(page, 'j', 12);
  await waitEvent(page, 'arrowLanded');
  const firedAt = (await event(page, 'fired')).tick;
  const hits = await page.evaluate(() => window.__events.filter((e) => e.type === 'targetHit').length);
  expect(await keys(page)).toEqual(expect.arrayContaining(['bowDraw', 'bowRelease']));
  expect((await sounds(page)).find((s) => s.key === 'bowRelease')?.at).toBe(firedAt);
  if (hits === 0) await waitSound(page, 'arrowMiss');

  // An arrow placed on a target 5 px off center: a thunk for its ring band.
  await hitStillTarget(page, 5);
  await waitEvent(page, 'targetHit');
  const hit = await page.evaluate(() => window.__events.filter((e) => e.type === 'targetHit').at(-1));
  const band = hit.ring <= 4 ? 'arrowThunkOuter' : hit.ring <= 7 ? 'arrowThunkMid' : 'arrowThunkInner';
  await waitSound(page, band);
  expect((await sounds(page)).find((s) => s.key === band)?.at).toBe(hit.tick);
  expect(problems).toEqual([]);
});

test('no hoofbeat plays while the pause menu is open', async ({ page }) => {
  const problems = await ride(page);
  await waitSound(page, 'hoofTrot');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__GAME__.scene.isActive('Pause'));
  await clearSounds(page);
  // A trot stride is 24 ticks (0.4 s); wait well over two strides of frames.
  await page.waitForTimeout(1000);
  await waitFrames(page, 10);
  expect((await keys(page)).filter((k) => k.startsWith('hoof'))).toEqual([]);
  expect(problems).toEqual([]);
});

test('a ride with sound replays to the same state from its recorded inputs', async ({ page }) => {
  // The replay runs the engine alone, with no sound at all, so a match shows sound changed nothing.
  const problems = await openGame(page);
  await startCourse(page);
  await clearSounds(page);
  await page.keyboard.press('w');
  await page.keyboard.down('ArrowLeft');
  await page.keyboard.down('j');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.tick > 40);
  await page.keyboard.up('j');
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.tick > 150);
  const verdict = await page.evaluate(async () => {
    const scene = window.__GAME__.scene.getScene('Course');
    scene.scene.pause();
    const { playRide } = await import('/src/core/replay.js');
    const { startDay } = await import('/src/core/tournament.js');
    const { state } = playRide(startDay(scene.tournament), scene.inputs);
    return { edited: scene.edited, same: JSON.stringify(state) === JSON.stringify(scene.engine) };
  });
  expect(verdict).toEqual({ edited: false, same: true });
  expect(await keys(page)).toEqual(expect.arrayContaining(['bowRelease', 'paceUp', 'jump']));
  expect(problems).toEqual([]);
});

test('menus sound: confirm from the title, back on pausing and quitting', async ({ page }) => {
  const problems = await openGame(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'CourseIntro');
  expect(await keys(page)).toEqual(['uiSelect']);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await openPause(page);
  await clearSounds(page);
  await clickButton(page, 'Pause', 'quitButton');
  await waitForScene(page, 'Title');
  // The mouse moved onto QUIT (a tick), then QUIT went back.
  expect(await keys(page)).toEqual(['uiMove', 'uiBack']);
  expect(problems).toEqual([]);
});

test('opening the pause menu plays the back sound', async ({ page }) => {
  const problems = await ride(page);
  await openPause(page);
  expect(await keys(page)).toContain('uiBack');
  expect(problems).toEqual([]);
});

/** The SOUND button's label on a scene. */
const soundLabel = (page, scene) =>
  page.evaluate((k) => window.__GAME__.scene.getScene(k).soundButton.label.text, scene);
const tick = (page) => page.evaluate(() => window.__GAME__.scene.getScene('Course').engine.tick);

test('SOUND on the pause menu mutes, keeps the menu open, and the ride resumes from the same tick', async ({
  page,
}) => {
  const problems = await ride(page);
  await openPause(page);
  expect(await soundLabel(page, 'Pause')).toBe('SOUND: ON');
  const pausedAt = await tick(page);
  await clickButton(page, 'Pause', 'soundButton');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Pause').soundButton.label.text === 'SOUND: OFF');
  expect(await page.evaluate(() => window.__GAME__.scene.isActive('Pause'))).toBe(true);
  expect(await tick(page)).toBe(pausedAt);
  await clearSounds(page);
  await clickButton(page, 'Pause', 'resumeButton');
  await page.waitForFunction(() => !window.__GAME__.scene.isActive('Pause'));
  await page.waitForFunction((t) => window.__GAME__.scene.getScene('Course').engine.tick > t + 90, pausedAt);
  // Two trot strides and a button press later, still nothing started.
  expect(await keys(page)).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('saddle-shot.sound'))).toBe('off');
  expect(problems).toEqual([]);
});

test('M mutes and unmutes mid-course without pausing it', async ({ page }) => {
  const problems = await ride(page);
  await waitSound(page, 'hoofTrot');
  await page.keyboard.press('m');
  await clearSounds(page);
  const from = await tick(page);
  await page.waitForFunction((t) => window.__GAME__.scene.getScene('Course').engine.tick > t + 90, from);
  expect(await page.evaluate(() => window.__GAME__.scene.isActive('Pause'))).toBe(false);
  expect(await keys(page)).toEqual([]);
  await page.keyboard.press('m');
  await waitSound(page, 'hoofTrot');
  expect(problems).toEqual([]);
});

test('the mute choice survives a reload', async ({ page }) => {
  const problems = await openGame(page);
  expect(await soundLabel(page, 'Title')).toBe('SOUND: ON');
  await clickButton(page, 'Title', 'soundButton');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Title').soundButton.label.text === 'SOUND: OFF');
  await page.reload();
  await waitForScene(page, 'Title');
  await waitFrames(page);
  expect(await soundLabel(page, 'Title')).toBe('SOUND: OFF');
  await startCourse(page);
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Course').engine.tick > 90);
  expect(await keys(page)).toEqual([]);
  expect(problems).toEqual([]);
});

test('with local storage throwing, M still mutes for the visit', async ({ page }) => {
  await page.addInitScript(() => {
    const fail = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    Storage.prototype.getItem = fail;
    Storage.prototype.setItem = fail;
  });
  const problems = await openGame(page);
  await page.keyboard.press('m');
  await page.waitForFunction(() => window.__GAME__.scene.getScene('Title').soundButton.label.text === 'SOUND: OFF');
  await page.keyboard.press('Enter');
  await waitForScene(page, 'CourseIntro');
  expect(await keys(page)).toEqual([]);
  expect(problems).toEqual([]);
});

test('an idle title is silent, and the first input plays only its own sound', async ({ page }) => {
  const problems = await openGame(page);
  await page.waitForTimeout(2000);
  await waitFrames(page, 10);
  expect(await keys(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'CourseIntro');
  expect(await keys(page)).toEqual(['uiSelect']);
  expect(problems).toEqual([]);
});
