import { describe, expect, it } from 'vitest';
import { columnRoles, roleTextures, rowOfTop, sceneryFor } from '../src/view/GroundView.js';

describe('ground columns (SS-17)', () => {
  it('runs scenery, grass, verge edge, trail, verge edge, grass, scenery across 11 columns', () => {
    expect(columnRoles(11, 3, 2)).toEqual([
      'scenery',
      'scenery',
      'grass',
      'edgeLeft',
      'trail',
      'trail',
      'trail',
      'edgeRight',
      'grass',
      'scenery',
      'scenery',
    ]);
  });

  it('can narrow the scenery to one column', () => {
    expect(columnRoles(11, 3, 1).filter((r) => r === 'scenery')).toHaveLength(2);
    expect(columnRoles(11, 3, 1).filter((r) => r === 'grass')).toHaveLength(4);
  });

  it("draws a course's scenery from its day, a range's from the day it follows", () => {
    expect(sceneryFor({ day: 1 })).toBe('lists');
    expect(sceneryFor({ day: 3 })).toBe('village');
    expect(sceneryFor({ day: 6 })).toBe('castle');
    expect(roleTextures('castle').scenery).toBe('tile_castle');
  });

  it('numbers course rows from the start line up', () => {
    expect(rowOfTop(-32)).toBe(0);
    expect(rowOfTop(-64)).toBe(1);
    expect(rowOfTop(0)).toBe(-1);
  });
});
