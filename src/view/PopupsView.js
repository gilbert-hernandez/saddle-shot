import { COURSE, SUB, VIEW } from '../config/index.js';
import { tileKey } from '../core/obstacles.js';
import { targetCenter } from '../core/targets.js';
import { toWorld } from './camera.js';

// A hit's points (and DEAD CENTER) float up from its target and fade, in world space.
export default class PopupsView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./types.js').ViewContext} ctx
   */
  constructor(scene, { x0, course }) {
    this.scene = scene;
    this.x0 = x0;
    this.targets = course.objects.filter((o) => o.category === 'target');
    /** @type {{text: Phaser.GameObjects.Text, x: number, y: number, born: number}[]} */
    this.popups = [];
    /** The last popup's label, for tests. */
    this.last = '';
  }

  /**
   * @param {import('../core/engine.js').Event} event
   * @param {number} now
   */
  onEvent(event, now) {
    if (event.type !== 'targetHit') return;
    const target = this.targets.find((o) => tileKey(o) === event.key);
    if (!target) return;
    const center = targetCenter(target);
    const at = toWorld(this.x0, center.x, center.y + (COURSE.tile / 2) * SUB);
    this.last = event.deadCenter ? `+${event.points}\nDEAD CENTER` : `+${event.points}`;
    const text = this.scene.add
      .text(at.x, at.y, this.last, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: event.deadCenter ? '#fde047' : '#ffffff',
        stroke: '#000000',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5, 1)
      .setDepth(VIEW.depth.popups);
    this.popups.push({ text, ...at, born: now });
  }

  /**
   * @param {unknown} _state
   * @param {import('./types.js').Frame} frame
   */
  update(_state, { now }) {
    const { ms, rise } = VIEW.popup;
    this.popups = this.popups.filter((popup) => {
      const t = (now - popup.born) / ms;
      if (t >= 1) {
        popup.text.destroy();
        return false;
      }
      popup.text.setPosition(popup.x, popup.y - rise * t).setAlpha(1 - t * t);
      return true;
    });
  }
}
