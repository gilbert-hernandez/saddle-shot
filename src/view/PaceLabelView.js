import { touching } from '../core/obstacles.js';
import { addSceneLabel } from '../scenes/sceneLabel.js';

// Dev builds only: the scene label, and the pace (and MUD) at the playfield's top-left, clear of the
// HUD panels. The real pace icon comes with the HUD (SS-15).
export default class PaceLabelView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./types.js').ViewContext} ctx
   */
  constructor(scene, { x0, course }) {
    this.course = course;
    const label = addSceneLabel(scene);
    this.text = label
      ? scene.add
          .text(x0 + 4, 4, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ffffff',
            backgroundColor: '#000000',
          })
          .setScrollFactor(0)
          .setDepth(label.depth)
      : null;
  }

  /** @param {import('../core/engine.js').State} state */
  update({ rider, world }) {
    if (!this.text) return;
    const muddy =
      rider.air === 0 && touching(this.course.objects, rider.x, world.distance).some((o) => o.kind === 'mud');
    this.text.setText(`${rider.pace.toUpperCase()}${muddy ? ' MUD' : ''}`);
  }
}
