import Phaser from 'phaser';
import { COURSE, RULES, SUB, VIEW } from '../config/index.js';
import { aimOf, wobbleAmount } from '../core/bow.js';

// The draw meter above the rider (fills with draw strength, shakes with wobble) and the aim marker
// where a release now would land, with a ring showing how far wobble may move it. Hidden unless a
// draw is in progress and the rider isn't crashing.
export default class AimView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./types.js').ViewContext} ctx
   */
  constructor(scene, { x0 }) {
    this.x0 = x0;
    const depth = VIEW.depth.aim;
    this.frame = scene.add.image(0, 0, 'ui_draw_frame').setVisible(false).setDepth(depth);
    this.fill = scene.add.image(0, 0, 'ui_draw_fill').setOrigin(0, 0.5).setVisible(false).setDepth(depth);
    this.marker = scene.add.image(0, 0, 'ui_aim_marker').setVisible(false).setDepth(depth);
    this.ring = scene.add.graphics().setDepth(depth);
    /** The last frame's aim, for tests: the prediction and where the marker was drawn. */
    this.last = /** @type {{aim: ReturnType<typeof aimOf>, x: number, y: number, clamped: boolean} | null} */ (null);
  }

  /**
   * @param {import('../core/engine.js').State} state
   * @param {import('./types.js').Frame} frame
   */
  update(state, { scrolled }) {
    const aim = aimOf(state);
    const shown = aim !== null;
    this.frame.setVisible(shown);
    this.fill.setVisible(shown);
    this.marker.setVisible(shown);
    this.ring.clear();
    if (!shown) {
      this.last = null;
      return;
    }
    const { rider, bow } = state;

    // The meter, above the rider's head.
    const amp = wobbleAmount(bow.draw);
    const shake = amp > 0 ? Phaser.Math.Between(-amp, amp) / 4 : 0;
    const x = this.x0 + rider.x / SUB + shake;
    const y = -scrolled - rider.height / SUB - 36;
    const width = this.fill.width;
    const full = Math.min(bow.draw, RULES.bow.fullDrawTicks) / RULES.bow.fullDrawTicks;
    this.frame.setPosition(x, y);
    this.fill.setPosition(x - width / 2, y).setCrop(0, 0, Math.round(width * full), this.fill.height);

    // The marker, kept whole on the playfield.
    const px = aim.x / SUB;
    const half = this.marker.width / 2;
    const inside = Math.max(half, Math.min(COURSE.width - half, px));
    const clamped = inside !== px;
    const mx = this.x0 + inside;
    const my = -aim.y / SUB;
    this.marker.setPosition(mx, my).setAlpha(clamped ? VIEW.aim.clampedAlpha : 1);
    if (aim.wobble > 0) {
      this.ring.lineStyle(1, VIEW.aim.ringColor, VIEW.aim.ringAlpha).strokeCircle(mx, my, aim.wobble);
    }
    this.last = { aim, x: mx, y: my, clamped };
  }
}
