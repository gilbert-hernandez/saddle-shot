import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

// Runs against the production build. There's no game hook there by design, so it watches the text
// Phaser draws: every string passed to fillText is recorded.
test('production has no hook, no debug keys, and the plain version label', async ({ page }) => {
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()));
  await page.addInitScript(() => {
    const w = /** @type {any} */ (window);
    w.__texts = [];
    const draw = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
      w.__texts.push(text);
      return /** @type {any} */ (draw).call(this, text, ...rest);
    };
  });
  const texts = () => page.evaluate(() => /** @type {any} */ (window).__texts.slice());
  await page.goto('/');
  await expect.poll(texts).toContain('START');
  expect(await page.evaluate(() => '__GAME__' in window)).toBe(false);
  expect(await page.evaluate(() => '__SOUNDS__' in window)).toBe(false);
  // SS-17: every manifest file is delivered, so nothing is drawn by a placeholder.
  expect(await page.evaluate(() => document.documentElement.dataset.placeholders)).toBe('0');
  expect(await texts()).toContain(`v${version}`);
  // No dev label, scene labels or debug hint.
  expect((await texts()).filter((t) => /-dev|^\[|^dev:/.test(t))).toEqual([]);

  // Into the Day 1 course: Enter, then Enter again to skip the intro.
  await page.keyboard.press('Enter');
  await expect.poll(texts).toContain('DAY 1');
  await page.keyboard.press('Enter');
  await expect.poll(texts).toContain('QUIVER 12');

  // T and G do nothing: in dev they'd have opened Bonus Range or Game Over by now. Esc still
  // opening Pause proves key input works.
  await page.keyboard.press('t');
  await page.keyboard.press('g');
  await page.waitForTimeout(1500);
  expect((await texts()).filter((t) => /BONUS RANGE|GAME OVER/.test(t))).toEqual([]);
  await page.keyboard.press('Escape');
  await expect.poll(texts).toContain('PAUSED');
  expect(problems.filter((p) => !/GPU stall|GL Driver/.test(p))).toEqual([]);
});

// SS-14: the record key does nothing in production. The run seed comes from the clock in production,
// so the clock is fixed to a time whose seed is 232, where riding with no input loses Day 1 soonest.
test('production records the score but has no record download key', async ({ page }) => {
  test.setTimeout(180_000);
  await page.clock.setFixedTime(400 * 2 ** 32 + 232);
  await page.addInitScript(() => {
    const w = /** @type {any} */ (window);
    w.__texts = [];
    const draw = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
      w.__texts.push(text);
      return /** @type {any} */ (draw).call(this, text, ...rest);
    };
  });
  const texts = () => page.evaluate(() => /** @type {any} */ (window).__texts.slice());
  await page.goto('/');
  await expect.poll(texts).toContain('START');
  await page.keyboard.press('Enter');
  await expect.poll(texts).toContain('DAY 1');
  await page.keyboard.press('Enter');
  await expect.poll(texts, { timeout: 150_000 }).toContain('GAME OVER');
  await expect.poll(texts).toContain('NEW BEST');
  let downloaded = false;
  page.on('download', () => (downloaded = true));
  await page.keyboard.press('r');
  await page.waitForTimeout(1000);
  expect(downloaded).toBe(false);
  expect(await page.evaluate(() => localStorage.getItem('saddle-shot.lastRecord'))).not.toBeNull();
});
