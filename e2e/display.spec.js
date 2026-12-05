import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { MANIFEST } from '../src/assets/manifest.js';
import { gameToPage, openGame, startCourse, waitForScene, waitFrames } from './support.js';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

/** The game size a window calls for (SS-16): landscape 960x540, or portrait 360 wide, 640-780 tall. */
function gameSizeFor({ width, height }) {
  if (width >= height) return { width: 960, height: 540 };
  return { width: 360, height: Math.min(780, Math.max(640, Math.floor((360 * height) / width / 2) * 2)) };
}

for (const size of [
  { width: 960, height: 540 },
  { width: 1400, height: 600 },
  { width: 1920, height: 1080 },
  { width: 800, height: 800 },
  { width: 640, height: 360 },
  { width: 390, height: 844 },
  { width: 360, height: 640 },
  { width: 414, height: 896 },
  { width: 600, height: 2000 },
]) {
  test(`fits and centers at ${size.width}x${size.height}, unsmoothed`, async ({ page }) => {
    const problems = await openGame(page);
    await page.setViewportSize(size);
    const game = gameSizeFor(size);
    const scale = Math.min(size.width / game.width, size.height / game.height);
    const canvas = page.locator('#game canvas');
    await expect.poll(async () => Math.abs((await canvas.boundingBox()).width - game.width * scale)).toBeLessThan(2);
    await waitFrames(page);
    const box = await canvas.boundingBox();
    expect(await canvas.evaluate((c) => [c.width, c.height])).toEqual([game.width, game.height]);
    expect(Math.abs(box.height - game.height * scale)).toBeLessThan(2);
    expect(Math.abs(box.x - (size.width - box.width) / 2)).toBeLessThan(2);
    expect(Math.abs(box.y - (size.height - box.height) / 2)).toBeLessThan(2);
    expect(await canvas.evaluate((c) => getComputedStyle(c).imageRendering)).toMatch(/pixelated|crisp/);
    expect(problems).toEqual([]);
  });
}

test('the title shows the dev version label with the commit', async ({ page }) => {
  const problems = await openGame(page);
  const commit = execSync('git rev-parse --short HEAD').toString().trim();
  const label = await page.evaluate(() => window.__GAME__.scene.getScene('Title').versionText.text);
  expect(label).toBe(`v${version}-dev (${commit})`);
  expect(problems).toEqual([]);
});

// `?placeholders=` keeps a spritesheet and an image as placeholders even once their art is delivered
// (SS-17), so this keeps testing the fallback after every PNG is in.
const FORCED = ['rider_archer_gallop', 'ui_logo'];

test('missing art becomes placeholders of the declared size, with one warning listing every key', async ({ page }) => {
  const warnings = [];
  page.on('console', (m) => m.text().startsWith('[assets]') && warnings.push(m.text()));
  const problems = await openGame(page, `/?placeholders=${FORCED.join(',')}`);
  const { keys, frames } = await page.evaluate(() => {
    const game = window.__GAME__;
    const keys = game.registry.get('placeholders');
    const frames = Object.fromEntries(
      keys.map((k) => {
        const texture = game.textures.get(k);
        const { width, height } = texture.get(0);
        // Spritesheets have numbered frames plus __BASE; images just __BASE.
        return [k, { width, height, count: Math.max(1, texture.frameTotal - 1) }];
      }),
    );
    return { keys, frames };
  });
  const delivered = new Set(
    MANIFEST.filter((e) => !keys.includes(e.key)).map((e) => e.key), // PNGs present in src/assets/img/
  );
  expect(keys.length + delivered.size).toBe(MANIFEST.length);
  for (const key of FORCED) expect(keys).toContain(key);
  // The page shows the same count, for the production test (SS-17).
  expect(await page.evaluate(() => document.documentElement.dataset.placeholders)).toBe(String(keys.length));
  expect(warnings).toHaveLength(1);
  for (const entry of MANIFEST.filter((e) => keys.includes(e.key))) {
    expect(warnings[0]).toContain(entry.key);
    expect(frames[entry.key], entry.key).toEqual({
      width: entry.frameWidth,
      height: entry.frameHeight,
      count: entry.frames,
    });
  }
  expect(problems).toEqual([]);
});

test('a desktop browser shows only the pause button of the touch controls, even in portrait (SS-16)', async ({
  page,
}) => {
  const problems = await openGame(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => window.__GAME__.scale.gameSize.width === 360);
  await startCourse(page);
  const shown = await page.evaluate(() => {
    const { touch } = window.__GAME__.scene.getScene('UI');
    return [touch.shown, touch.buttons.some((b) => b.sprite.visible), touch.pad.visible, touch.pauseButton.visible];
  });
  expect(shown).toEqual([false, false, false, true]);
  // A mouse click on the empty steer zone does nothing; a click on pause opens the pause menu.
  const at = async (name) => {
    const spot = await page.evaluate((n) => window.__GAME__.scene.getScene('UI').touch.layout.touch[n], name);
    return gameToPage(page, spot.x, spot.y);
  };
  const pad = await at('pad');
  await page.mouse.click(pad.x, pad.y);
  await waitFrames(page, 5);
  expect(await page.evaluate(() => window.__GAME__.scene.isActive('Pause'))).toBe(false);
  const pause = await at('pause');
  await page.mouse.click(pause.x, pause.y);
  await waitForScene(page, 'Pause');
  expect(problems).toEqual([]);
});
