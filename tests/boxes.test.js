import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { RULES } from '../src/config/rules.js';
import { asset } from '../src/assets/manifest.js';
import { BY_KIND } from '../src/courses/legend.js';
import { ART } from '../src/view/ObjectsView.js';

// SS-18: every obstacle's hitbox sits inside what its art draws, so a crash only happens when the
// sprites visibly touch. Reads david's PNGs (8-bit RGBA, as delivered) and measures, over every
// frame of a strip, how far the drawn pixels reach from the column's center and how high above the
// start of the object's first row, placed the way ObjectsView places them: centered on its rows, or
// on the art if that is taller.

/** Pixels of an 8-bit RGBA PNG: {width, height, alpha(x, y)}. */
function readPng(path) {
  const bytes = readFileSync(path);
  let width = 0;
  let height = 0;
  const data = [];
  for (let at = 8; at < bytes.length;) {
    const length = bytes.readUInt32BE(at);
    const type = bytes.toString('latin1', at + 4, at + 8);
    const body = bytes.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      expect({ depth: body[8], colorType: body[9] }, path).toEqual({ depth: 8, colorType: 6 });
    } else if (type === 'IDAT') data.push(body);
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(data));
  const stride = width * 4;
  const rows = [];
  let previous = new Uint8Array(stride);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const line = Uint8Array.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let x = 0; x < stride; x += 1) {
      const a = x >= 4 ? line[x - 4] : 0;
      const b = previous[x];
      const c = x >= 4 ? previous[x - 4] : 0;
      const p = a + b - c;
      const paeth =
        Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c)
          ? a
          : Math.abs(p - b) <= Math.abs(p - c)
            ? b
            : c;
      const add = [0, a, b, (a + b) >> 1, paeth][filter];
      line[x] = (line[x] + add) & 255;
    }
    rows.push(line);
    previous = line;
  }
  return { width, height, alpha: (x, y) => rows[y][x * 4 + 3] };
}

/** What a kind's art draws, in box units: halfWidth from the column center, bottom..top in px. */
function artExtent(kind) {
  const entry = asset(ART[kind]);
  const { width, height, alpha } = readPng(`src/assets/img/${entry.file}`);
  const frameWidth = entry.frameWidth ?? width;
  const frameHeight = entry.frameHeight ?? height;
  let [minX, maxX, minY, maxY] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let y = 0; y < frameHeight; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (alpha(x, y) <= 32) continue;
      const fx = x % frameWidth;
      [minX, maxX, minY, maxY] = [Math.min(minX, fx), Math.max(maxX, fx), Math.min(minY, y), Math.max(maxY, y)];
    }
  }
  const middle = Math.max(BY_KIND[kind].rows * RULES.tile, frameHeight) / 2;
  const top = middle + frameHeight / 2;
  return {
    halfWidth: Math.max(frameWidth / 2 - minX, maxX + 1 - frameWidth / 2),
    bottom: top - (maxY + 1),
    top: top - minY,
  };
}

describe('obstacle hitboxes and the art (SS-18)', () => {
  it.each(Object.keys(RULES.obstacles.boxes))('%s: the box lies inside what the art draws', (kind) => {
    const box = RULES.obstacles.boxes[kind];
    const art = artExtent(kind);
    expect(box.halfWidth, 'halfWidth').toBeLessThanOrEqual(art.halfWidth);
    expect(box.bottom, 'bottom').toBeGreaterThanOrEqual(art.bottom);
    expect(box.top, 'top').toBeLessThanOrEqual(art.top);
  });
});
