import { describe, expect, it } from 'vitest';
import { CATEGORIES, MANIFEST } from '../src/assets/manifest.js';
import {
  CATEGORY_COLORS,
  CATEGORY_SHAPES,
  SHAPE_NAMES,
  drawPlaceholderCanvas,
  shade,
  shapeSpans,
} from '../src/assets/placeholders.js';

// Minimal stand-in for document/canvas that records fillRect calls.
const fakeDoc = {
  createElement: () => {
    const calls = [];
    return {
      width: 0,
      height: 0,
      calls,
      getContext: () => ({
        fillStyle: '',
        fillRect(x, y, w, h) {
          calls.push({ x, y, w, h, color: this.fillStyle });
        },
      }),
    };
  },
};
/** @param {any} entry @returns {any} */
const draw = (entry) => drawPlaceholderCanvas(entry, /** @type {any} */ (fakeDoc));

/** Pixels of a shape as "x,y,tone", i.e. what is left when color is removed. */
function grayscalePixels(shape, w, h) {
  const set = new Set();
  for (const s of shapeSpans(shape, w, h)) for (let x = s.x; x < s.x + s.w; x++) set.add(`${x},${s.y},${s.tone}`);
  return set;
}
const difference = (a, b) => [...a].filter((p) => !b.has(p)).length + [...b].filter((p) => !a.has(p)).length;

describe('placeholders', () => {
  it('has a color and a known shape for every category', () => {
    for (const c of CATEGORIES) {
      expect(CATEGORY_COLORS[c], c).toMatch(/^#[0-9a-f]{6}$/);
      expect(SHAPE_NAMES, c).toContain(CATEGORY_SHAPES[c]);
    }
  });

  it('matches the declared size, draws something, and stays inside the canvas', () => {
    for (const e of MANIFEST) {
      const c = draw(e);
      expect([c.width, c.height], e.key).toEqual([e.frameWidth * e.frames, e.frameHeight]);
      expect(c.calls.length, e.key).toBeGreaterThan(0);
      for (const r of c.calls) {
        expect(Math.min(r.x, r.y), e.key).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w, e.key).toBeLessThanOrEqual(c.width);
        expect(r.y + r.h, e.key).toBeLessThanOrEqual(c.height);
      }
    }
  });

  it('tells target, obstacle and rider apart by shape alone (grayscale)', () => {
    const [w, h] = [32, 48];
    const shapes = ['target', 'obstacle', 'rider'].map((c) => [c, grayscalePixels(CATEGORY_SHAPES[c], w, h)]);
    for (const [a, pa] of shapes) {
      for (const [b, pb] of shapes) {
        if (a !== b) expect(difference(pa, pb), `${a} vs ${b}`).toBeGreaterThan(200);
      }
    }
  });

  it('marks each frame of a sheet differently', () => {
    const e = MANIFEST.find((m) => m.key === 'rider_archer_gallop');
    const c = draw(e);
    const tickColor = shade(CATEGORY_COLORS.rider, 0.8);
    const ticksIn = (frame) =>
      c.calls.filter((r) => r.color === tickColor && r.x >= frame * 32 && r.x < (frame + 1) * 32).length;
    expect([0, 1, 2, 3].map(ticksIn)).toEqual([1, 2, 3, 4]);
  });

  it('builds spans that never overlap within a row', () => {
    for (const shape of SHAPE_NAMES) {
      const spans = shapeSpans(shape, 32, 32);
      const seen = new Set();
      for (const s of spans) {
        for (let x = s.x; x < s.x + s.w; x++) {
          const k = `${x},${s.y}`;
          expect(seen.has(k), `${shape} ${k}`).toBe(false);
          seen.add(k);
        }
      }
    }
  });

  it('darkens colors', () => {
    expect(shade('#ffffff', 0.5)).toBe('#808080');
  });
});
