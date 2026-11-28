import { expect, test } from '@playwright/test';
import { blurWindow, openGame } from './support.js';

/** Counts the blurs Phaser sees from now on. */
const countBlurs = (page) =>
  page.evaluate(() => {
    const w = /** @type {any} */ (window);
    w.__blurs = 0;
    w.__GAME__.events.on('blur', () => w.__blurs++);
  });
const blurs = (page) => page.evaluate(() => /** @type {any} */ (window).__blurs);

test('a blur the test sends reaches the game', async ({ page }) => {
  const problems = await openGame(page);
  await countBlurs(page);
  await blurWindow(page);
  await expect.poll(() => blurs(page)).toBe(1);
  expect(problems).toEqual([]);
});

test("the browser's own focus loss doesn't reach the game", async ({ page }) => {
  // Registered before openGame's filter, so it sees the trusted blurs the filter stops.
  await page.addInitScript(() => {
    const w = /** @type {any} */ (window);
    w.__trustedBlurs = 0;
    window.addEventListener('blur', (e) => e.isTrusted && w.__trustedBlurs++, true);
  });
  const problems = await openGame(page);
  await countBlurs(page);
  // Focus moving into a frame: the game's window loses focus for real (a trusted blur).
  await page.evaluate(() => {
    const frame = document.createElement('iframe');
    frame.srcdoc = '<input>';
    Object.assign(frame.style, { position: 'fixed', left: '0', top: '0', width: '80px', height: '30px' });
    document.body.append(frame);
  });
  await page.frameLocator('iframe').locator('input').click();
  await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__trustedBlurs)).toBeGreaterThan(0);
  expect(await blurs(page)).toBe(0);
  expect(problems).toEqual([]);
});
