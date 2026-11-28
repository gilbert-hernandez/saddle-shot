import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATEGORIES, MANIFEST, asset, keyFor, validate } from '../src/assets/manifest.js';

const assetsMd = readFileSync(new URL('../ASSETS.md', import.meta.url), 'utf8');

/** Rows of the ASSETS.md tables: | Ticket | `file` | W×H | frames | notes | */
function parseAssetsTable(md) {
  const rows = [];
  for (const line of md.split('\n')) {
    const m = line.match(/^\|\s*(SS-\d+)\s*\|\s*`([^`]+)`\s*\|\s*(\d+)×(\d+)\s*\|\s*(\d+)\s*\|/);
    if (m) rows.push({ ticket: m[1], file: m[2], frameWidth: +m[3], frameHeight: +m[4], frames: +m[5] });
  }
  return rows;
}
const signature = (e) => `${e.ticket} ${e.file} ${e.frameWidth}x${e.frameHeight} x${e.frames}`;

describe('asset manifest', () => {
  it('is valid', () => {
    expect(validate()).toEqual([]);
  });

  it('derives keys from file names', () => {
    for (const e of MANIFEST) expect(e.key).toBe(keyFor(e.file));
  });

  it('declares the gallop as a 4-frame 32x48 sheet', () => {
    expect(asset('rider_archer_gallop')).toMatchObject({
      type: 'spritesheet',
      frameWidth: 32,
      frameHeight: 48,
      frames: 4,
    });
  });

  it('covers Art tickets SS-22 to SS-28 and every category', () => {
    expect([...new Set(MANIFEST.map((e) => e.ticket))].sort()).toEqual([
      'SS-22',
      'SS-23',
      'SS-24',
      'SS-25',
      'SS-26',
      'SS-27',
      'SS-28',
    ]);
    expect([...new Set(MANIFEST.map((e) => e.category))].sort()).toEqual([...CATEGORIES].sort());
  });

  it('throws on unknown keys', () => {
    expect(() => asset('nope')).toThrow(/Unknown asset key/);
  });

  it('matches ASSETS.md exactly (tickets, files, sizes, frame counts)', () => {
    expect(parseAssetsTable(assetsMd).map(signature).sort()).toEqual(MANIFEST.map(signature).sort());
  });
});

describe('validate() names the bad entry', () => {
  const bad = (changes) => validate([{ ...MANIFEST[0], ...changes }]).join('\n');

  it('duplicate key and file', () => {
    const errors = validate([MANIFEST[0], MANIFEST[0]]).join('\n');
    expect(errors).toContain(`duplicate key "${MANIFEST[0].key}"`);
    expect(errors).toContain(`duplicate file "${MANIFEST[0].file}"`);
  });

  it.each([
    ['prefix', { file: 'rider_archer_trot.png' }, /bad file name "rider_archer_trot.png"/],
    ['no name', { file: 'ss_rider.png' }, /bad file name "ss_rider.png"/],
    ['size', { frameWidth: 0 }, /rider_archer_trot.*frame size/],
    ['frames', { frames: 0 }, /rider_archer_trot.*frames must be/],
    ['type', { type: 'x' }, /unknown type/],
    ['category', { category: 'x' }, /unknown category/],
    ['category vs file', { category: 'target' }, /doesn't match the file name/],
    ['image frames', { type: 'image' }, /exactly 1 frame/],
  ])('%s', (_name, changes, message) => {
    expect(bad(changes)).toMatch(message);
  });
});
