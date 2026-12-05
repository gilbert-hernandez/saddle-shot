import { COURSE, SUB, VIEW, trailColumnRange } from '../config/index.js';
import { finishLine } from '../core/course.js';
import { DAYS } from '../courses/index.js';
import { tallestPlayfield } from '../layout/layout.js';
import { pick } from './tileHash.js';

// The ground (SS-17): a grid of tiles in world space, one row per course row, recycled as the camera
// scrolls. Columns from the edge in: the day's scenery (lists, castle or village), grass, the verge
// edge, then the trail. Each tile shows a variant picked by its column and course row, so the same
// spot always looks the same, however it scrolled in and whatever the screen. The finish line (SS-9)
// is a row of tiles across the trail, with its bottom edge on the line, placed once.

/** @typedef {'scenery' | 'grass' | 'edgeLeft' | 'trail' | 'edgeRight'} Role */

/**
 * What each playfield column is, left to right.
 * @param {number} [columns]
 * @param {number} [trail] trail columns
 * @param {number} [scenery] scenery columns on each side
 * @returns {Role[]}
 */
export function columnRoles(
  columns = COURSE.columns,
  trail = COURSE.trailColumns,
  scenery = VIEW.ground.sceneryColumns,
) {
  const { first, last } = trailColumnRange(columns, trail);
  return Array.from({ length: columns }, (_, col) => {
    if (col >= first && col <= last) return 'trail';
    if (col === first - 1) return 'edgeLeft';
    if (col === last + 1) return 'edgeRight';
    return col < scenery || col >= columns - scenery ? 'scenery' : 'grass';
  });
}

/**
 * The scenery a course is drawn with: its day's (a Bonus Range has the day it follows).
 * @param {{day: number}} course
 * @returns {import('../courses/days.js').Scenery}
 */
export const sceneryFor = (course) => DAYS[course.day - 1].scenery;

/**
 * The texture for each role.
 * @param {import('../courses/days.js').Scenery} scenery
 * @returns {Record<Role, string>}
 */
export const roleTextures = (scenery) => ({
  scenery: `tile_${scenery}`,
  grass: 'tile_grass',
  edgeLeft: 'tile_verge_left',
  trail: 'tile_trail',
  edgeRight: 'tile_verge_right',
});

/**
 * The course row a tile with its top at world y `top` (a multiple of the tile size) belongs to: row 0
 * is the tile just above world y 0, where the course starts.
 * @param {number} top
 */
export const rowOfTop = (top) => -top / COURSE.tile - 1;

export default class GroundView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./types.js').ViewContext} ctx
   */
  constructor(scene, { x0, course }) {
    const { tile } = COURSE;
    const { first, last } = trailColumnRange();
    this.x0 = x0;
    this.top = 0;
    this.scenery = sceneryFor(course);
    const textures = roleTextures(this.scenery);
    /** Texture and variant count per column. */
    this.columns = columnRoles().map((role) => {
      const key = textures[role];
      return { key, variants: Math.max(1, scene.textures.get(key).frameTotal - 1) };
    });
    // Enough rows for any screen's playfield (SS-16) plus the one partly scrolled in, so a rotation
    // never shows a gap.
    const count = Math.ceil(tallestPlayfield() / tile) + 1;
    /** @type {{top: number | null, images: Phaser.GameObjects.Image[]}[]} */
    this.rows = Array.from({ length: count }, () => ({
      top: null,
      images: this.columns.map(({ key }, col) =>
        scene.add
          .image(x0 + col * tile, 0, key, 0)
          .setOrigin(0)
          .setDepth(VIEW.depth.ground),
      ),
    }));

    const finishY = -finishLine(course) / SUB;
    this.finish = [];
    for (let col = first; col <= last; col += 1) {
      this.finish.push(
        scene.add
          .image(x0 + col * tile, finishY, 'tile_finish')
          .setOrigin(0, 1)
          .setDepth(VIEW.depth.ground),
      );
    }
  }

  /**
   * Which texture and frame the tile at `col` in course row `row` shows.
   * @param {number} col
   * @param {number} row
   */
  tileAt(col, row) {
    const { key, variants } = this.columns[col];
    return { key, frame: pick(col, row, variants) };
  }

  /**
   * @param {unknown} _state
   * @param {import('./types.js').Frame} frame
   */
  update(_state, frame) {
    const { tile } = COURSE;
    /** The world y at the top of the view this frame (how far the ground has scrolled, negated). */
    this.top = frame.view.top;
    const firstTop = Math.floor(frame.view.top / tile) * tile;
    const n = this.rows.length;
    for (let i = 0; i < n; i += 1) {
      const top = firstTop + i * tile;
      // Each row slot always takes the same rows (every n-th), so only rows that just scrolled in change.
      const slot = this.rows[(((top / tile) % n) + n) % n];
      if (slot.top === top) continue;
      slot.top = top;
      const row = rowOfTop(top);
      slot.images.forEach((image, col) => {
        const { key, frame: variant } = this.tileAt(col, row);
        image.setTexture(key, variant).setY(top);
      });
    }
  }
}
