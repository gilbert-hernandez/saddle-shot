import { describe, expect, it } from 'vitest';
import { forcedPlaceholders } from '../src/assets/forcedPlaceholders.js';

const known = new Set(['rider_archer_gallop', 'ui_logo', 'tile_trail']);

describe('forcedPlaceholders', () => {
  it('reads known keys from the query string in dev builds', () => {
    expect([...forcedPlaceholders('?placeholders=ui_logo,rider_archer_gallop', true, known)].sort()).toEqual([
      'rider_archer_gallop',
      'ui_logo',
    ]);
  });

  it('ignores unknown keys, blanks and other parameters', () => {
    expect([...forcedPlaceholders('?seed=4&placeholders=nope,, tile_trail', true, known)]).toEqual(['tile_trail']);
    expect(forcedPlaceholders('?seed=4', true, known).size).toBe(0);
  });

  it('is empty in production builds', () => {
    expect(forcedPlaceholders('?placeholders=ui_logo', false, known).size).toBe(0);
  });
});
