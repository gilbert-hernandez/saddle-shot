import { describe, expect, it } from 'vitest';
import { columnRoles, columnTiles, rowOfTop, sceneryFor, usableFrames } from '../src/view/GroundView.js';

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
  });

  it('puts the castle wall at the edge of the screen, mirrored on the right, and flagstones inside', () => {
    const tiles = columnTiles('castle', columnRoles(11, 3, 2));
    expect(tiles[0]).toEqual({ key: 'tile_castle', frames: [2], flip: false });
    expect(tiles[10]).toEqual({ key: 'tile_castle', frames: [2], flip: true });
    expect(tiles[1]).toEqual({ key: 'tile_castle', frames: [0, 1], flip: false });
    expect(tiles[9]).toEqual({ key: 'tile_castle', frames: [0, 1], flip: false });
    expect(tiles.slice(2, 9).map((t) => t.key)).toEqual([
      'tile_grass',
      'tile_verge_left',
      'tile_trail',
      'tile_trail',
      'tile_trail',
      'tile_verge_right',
      'tile_grass',
    ]);
    expect(tiles.slice(2, 9).every((t) => t.frames === null && !t.flip)).toBe(true);
  });

  it('mirrors each edge piece on the side it was not drawn for', () => {
    const village = columnTiles('village', columnRoles(11, 3, 2));
    // The eaves are drawn on the right of the tile, the fence for the left-hand verge.
    expect([village[0].flip, village[1].flip, village[9].flip, village[10].flip]).toEqual([true, false, true, false]);
    const lists = columnTiles('lists', columnRoles(11, 3, 2));
    expect(lists.map((t) => t.key).slice(0, 2)).toEqual(['tile_grass', 'tile_lists']);
    expect(lists.map((t) => t.key).slice(9)).toEqual(['tile_lists', 'tile_grass']);
    expect(lists.some((t) => t.flip)).toBe(false);
  });

  it('repeats the innermost scenery column when there are more scenery columns than planned', () => {
    const tiles = columnTiles('castle', columnRoles(11, 3, 3));
    expect(tiles.slice(0, 3).map((t) => t.frames)).toEqual([[2], [0, 1], [0, 1]]);
  });

  it('fails for a scenery with no ground plan', () => {
    expect(() => columnTiles(/** @type {any} */ ('moon'))).toThrow('moon');
  });

  it("picks only frames the texture has, falling back to the first (a placeholder's only frame)", () => {
    expect(usableFrames(null, 4)).toEqual([0, 1, 2, 3]);
    expect(usableFrames([2], 4)).toEqual([2]);
    expect(usableFrames([2], 1)).toEqual([0]);
    expect(usableFrames([0, 1], 1)).toEqual([0]);
  });

  it('numbers course rows from the start line up', () => {
    expect(rowOfTop(-32)).toBe(0);
    expect(rowOfTop(-64)).toBe(1);
    expect(rowOfTop(0)).toBe(-1);
  });
});
