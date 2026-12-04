import { COURSE, SUB, VIEW } from '../config/index.js';
import { tileKey } from '../core/obstacles.js';
import { targetCenter } from '../core/targets.js';
import { toWorld } from './camera.js';
import { popupLines } from './labels.js';

// Popups float up and fade, in world space: a hit's points, its ring with the crowd multiplier the
// arrow was fired at (SS-15) and DEAD CENTER above its target (where it was on the landing tick, for a
// moving one), a penalty object hit's lost points (-N, in the
// warning color) above the object, and ROYAL VOLLEY! above the rider when one is called (SS-10).
export default class PopupsView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./types.js').ViewContext} ctx
   */
  constructor(scene, { x0, course }) {
    this.scene = scene;
    this.x0 = x0;
    this.targets = course.objects.filter((o) => o.category === 'target');
    this.penalties = course.objects.filter((o) => o.category === 'penalty');
    /** The rider's last drawn spot, where ROYAL VOLLEY! appears. */
    this.rider = { x: 0, y: 0 };
    /** @type {{text: Phaser.GameObjects.Text, x: number, y: number, born: number}[]} */
    this.popups = [];
    /** The last popup's label, and the last few, newest last, for tests. */
    this.last = '';
    /** @type {string[]} */
    this.recent = [];
  }

  /**
   * @param {import('../core/engine.js').Event} event
   * @param {number} now
   */
  onEvent(event, now) {
    if (event.type === 'volleyReady') {
      this.spawn(this.rider, 'ROYAL VOLLEY!', VIEW.popup.volleyColor, now);
      return;
    }
    if (event.type !== 'targetHit' && event.type !== 'penaltyHit') return;
    const objects = event.type === 'targetHit' ? this.targets : this.penalties;
    const object = objects.find((o) => tileKey(o) === event.key);
    if (!object) return;
    // A hit's target center is where it was on the landing tick: the landing spot less its offset,
    // which also holds for moving targets (SS-11).
    const center = event.type === 'targetHit' ? { x: event.x - event.dx, y: event.y - event.dy } : targetCenter(object);
    const at = toWorld(this.x0, center.x, center.y + (COURSE.tile / 2) * SUB);
    if (event.type === 'penaltyHit') {
      this.spawn(at, `-${event.points}`, VIEW.popup.penaltyColor, now);
      return;
    }
    const label = popupLines(event).join('\n');
    this.spawn(at, label, event.deadCenter ? VIEW.popup.deadCenterColor : VIEW.popup.color, now);
  }

  /**
   * @param {{x: number, y: number}} at
   * @param {string} label
   * @param {string} color
   * @param {number} now
   */
  spawn(at, label, color, now) {
    this.last = label;
    this.recent = [...this.recent.slice(-7), label];
    const text = this.scene.add
      .text(at.x, at.y, label, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color,
        stroke: '#000000',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5, 1)
      .setDepth(VIEW.depth.popups);
    this.popups.push({ text, ...at, born: now });
  }

  /**
   * @param {import('../core/engine.js').State} state
   * @param {import('./types.js').Frame} frame
   */
  update(state, { now }) {
    this.rider = toWorld(this.x0, state.rider.x, state.world.distance - (COURSE.tile / 2) * SUB);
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
