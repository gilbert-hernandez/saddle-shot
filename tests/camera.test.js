import { describe, expect, it } from 'vitest';
import { RULES } from '../src/config/rules.js';
import { anchorFor, cameraScrollY, easeToward } from '../src/view/camera.js';
import { currentLayout } from '../src/layout/layout.js';

describe('camera', () => {
  const layout = currentLayout();
  const height = layout.screen.height;

  it('keeps every pace anchor in the bottom third, faster paces lower', () => {
    const ys = RULES.paces.map((pace) => anchorFor(/** @type {any} */ (pace), layout));
    for (const y of ys) {
      expect(y).toBeGreaterThanOrEqual((2 * height) / 3);
      expect(y).toBeLessThan(height);
    }
    expect(ys[1]).toBeGreaterThan(ys[0]);
    expect(ys[2]).toBeGreaterThan(ys[1]);
  });

  it('eases toward the target without overshooting, and converges', () => {
    let y = 400;
    let last = y;
    for (let i = 0; i < 200; i += 1) {
      y = easeToward(y, 450, 16, 250);
      expect(y).toBeGreaterThanOrEqual(last);
      expect(y).toBeLessThanOrEqual(450);
      last = y;
    }
    expect(450 - y).toBeLessThan(0.01);
  });

  it('does not depend on the frame rate', () => {
    const once = easeToward(400, 450, 32, 250);
    const twice = easeToward(easeToward(400, 450, 16, 250), 450, 16, 250);
    expect(Math.abs(once - twice)).toBeLessThan(1);
  });

  it('stays put with no time passed', () => {
    expect(easeToward(400, 450, 0, 250)).toBe(400);
  });

  it('scrolls by whole pixels and puts the rider at the anchor', () => {
    for (const scrolled of [0, 10.25, 1234.5, 999.99]) {
      const scroll = cameraScrollY(scrolled, 444);
      expect(Number.isInteger(scroll)).toBe(true);
      // The rider's world y is -scrolled; on screen that is world y - scroll.
      expect(Math.abs(-scrolled - scroll - 444)).toBeLessThanOrEqual(0.5);
    }
  });
});
