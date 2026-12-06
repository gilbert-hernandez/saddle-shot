import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SOUND } from '../src/config/index.js';

const folder = new URL('../src/assets/sfx/', import.meta.url);
const files = readdirSync(folder).filter((name) => name.endsWith('.wav'));
const entries = Object.entries(SOUND.sounds);

describe('sound list', () => {
  it('has a file for every declared sound', () => {
    const missing = entries.filter(([, s]) => !files.includes(s.file)).map(([, s]) => s.file);
    expect(missing).toEqual([]);
  });

  it('declares every WAV in the sound folder', () => {
    const declared = new Set(entries.map(([, s]) => s.file));
    expect(files.filter((name) => !declared.has(name))).toEqual([]);
  });

  it('uses each file once, with volumes within 0..1 and positive gaps', () => {
    const used = entries.map(([, s]) => s.file);
    expect(new Set(used).size).toBe(used.length);
    for (const [key, s] of entries) {
      expect(s.volume, key).toBeGreaterThan(0);
      expect(s.volume, key).toBeLessThanOrEqual(1);
      if (s.gapMs !== undefined) expect(s.gapMs, key).toBeGreaterThan(0);
    }
  });

  it('names a declared sound for every pace', () => {
    for (const pace of ['trot', 'canter', 'gallop']) {
      expect(SOUND.strides[pace].ticks).toBeGreaterThan(0);
      expect(SOUND.sounds[SOUND.strides[pace].sound]).toBeDefined();
    }
  });

  it('covers rings 1 to 10 with the bands, without gaps or overlaps', () => {
    const rings = Object.values(SOUND.rings).flatMap(([lo, hi]) =>
      Array.from({ length: hi - lo + 1 }, (_, i) => lo + i),
    );
    expect(rings.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});
