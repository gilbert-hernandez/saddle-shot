import { COURSE, SUB, VIEW, trailColumnRange } from '../config/index.js';
import { finishLine } from '../core/course.js';
import { DAYS } from '../courses/index.js';
import { tallestPlayfield } from '../layout/layout.js';
import { pick } from './tileHash.js';

// The ground (SS-17): a grid of tiles in world space, one row per course row, recycled as the camera
// scrolls. Columns from the edge in: the day's scenery (lists, castle or village), grass, the verge
// edge, then the trail. Each scenery column shows its own tile and variants from VIEW.ground.scenery
// (the wall or eaves at the edge of the screen, the ground inside), with edge pieces mirrored on the
// side they weren't drawn for. Each tile shows a variant picked by its column and course row, so the
// same spot always looks the same, however it scrolled in and whatever the screen. The finish line (SS-9)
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

/** The texture for each role other than scenery. */
const ROLE_TILES = {
  grass: 'tile_grass',
  edgeLeft: 'tile_verge_left',
  trail: 'tile_trail',
  edgeRight: 'tile_verge_right',
};

/**
 * @typedef {object} ColumnTile what one playfield column shows
 * @property {string} key texture
 * @property {number[] | null} frames the variants it picks from, or null for all of them
 * @property {boolean} flip mirrored (an edge piece on the other side from the one it is drawn for)
 */

/**
 * What each playfield column shows for a scenery, left to right: the roles' tiles, with the scenery
 * columns from VIEW.ground.scenery counted from the outside in on each side.
 * @param {import('../courses/days.js').Scenery} scenery
 * @param {Role[]} [roles]
 * @param {Record<string, {tile: string, frames?: number[], drawnFor?: string}[]>} [plan]
 * @returns {ColumnTile[]}
 */
export function columnTiles(scenery, roles = columnRoles(), plan = VIEW.ground.scenery) {
  const columns = plan[scenery];
  if (!columns?.length) throw new Error(`No ground plan for scenery: ${scenery}`);
  return roles.map((role, col) => {
    if (role !== 'scenery') return { key: ROLE_TILES[role], frames: null, flip: false };
    const left = col < roles.length / 2;
    const depth = left ? col : roles.length - 1 - col;
    const { tile, frames, drawnFor } = columns[Math.min(depth, columns.length - 1)];
    return {
      key: tile,
      frames: frames ?? null,
      flip: drawnFor !== undefined && drawnFor !== (left ? 'left' : 'right'),
    };
  });
}

/**
 * The frames a column may show: its planned ones that the texture has (a placeholder has only one),
 * or every frame.
 * @param {number[] | null} frames
 * @param {number} total frames in the texture
 */
export function usableFrames(frames, total) {
  const all = Array.from({ length: Math.max(1, total) }, (_, i) => i);
  const usable = (frames ?? all).filter((f) => f < all.length);
  return usable.length > 0 ? usable : [0];
}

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
    /** Texture, usable frames and mirroring per column. */
    this.columns = columnTiles(this.scenery).map(({ key, frames, flip }) => ({
      key,
      flip,
      frames: usableFrames(frames, scene.textures.get(key).frameTotal - 1),
    }));
    // Enough rows for any screen's playfield (SS-16) plus the one partly scrolled in, so a rotation
    // never shows a gap.
    const count = Math.ceil(tallestPlayfield() / tile) + 1;
    /** @type {{top: number | null, images: Phaser.GameObjects.Image[]}[]} */
    this.rows = Array.from({ length: count }, () => ({
      top: null,
      // Centered on its column, so a mirrored tile stays in place.
      images: this.columns.map(({ key, flip }, col) =>
        scene.add
          .image(x0 + col * tile + tile / 2, 0, key, 0)
          .setOrigin(0.5, 0)
          .setFlipX(flip)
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
    const { key, frames } = this.columns[col];
    return { key, frame: frames[pick(col, row, frames.length)] };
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
