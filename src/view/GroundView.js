import { COURSE, SUB, VIEW, trailColumnRange } from '../config/index.js';
import { finishLine } from '../core/course.js';
import { tallestPlayfield } from '../layout/layout.js';

// Grass, trail and verges: tile sprites fixed to the screen whose texture scrolls with the camera, so
// the tile grid lines up with the course rows in world space. The finish line (SS-9) is a row of
// tiles across the trail in world space, with its bottom edge on the line, placed once.
export default class GroundView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./types.js').ViewContext} ctx
   */
  constructor(scene, { x0, course }) {
    const { tile, width } = COURSE;
    const { first, last } = trailColumnRange();
    // Tall enough for any screen's playfield (SS-16), so a rotation never shows a gap.
    const height = tallestPlayfield();
    const strip = (x, w, key) =>
      scene.add.tileSprite(x, 0, w, height, key, 0).setOrigin(0).setScrollFactor(0).setDepth(VIEW.depth.ground);
    this.grass = strip(x0, width, 'tile_grass');
    this.trail = strip(x0 + first * tile, (last - first + 1) * tile, 'tile_trail');
    this.vergeLeft = strip(x0 + (first - 1) * tile, tile, 'tile_verge_left');
    this.vergeRight = strip(x0 + (last + 1) * tile, tile, 'tile_verge_right');
    this.strips = [this.grass, this.trail, this.vergeLeft, this.vergeRight];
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
   * @param {unknown} _state
   * @param {import('./types.js').Frame} frame
   */
  update(_state, frame) {
    // The texture pixel at screen y is world y = screen y + camera scroll.
    for (const strip of this.strips) strip.tilePositionY = frame.view.top;
  }
}
