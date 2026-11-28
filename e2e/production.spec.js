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
