import { SUB, VIEW } from '../config/index.js';
import { arrowPosition } from '../core/bow.js';
import { tileKey } from '../core/obstacles.js';
import { movingTargets, targetCenter } from '../core/targets.js';
import { inView, toWorld } from './camera.js';

// Arrows in flight (with a drawn arc) and the marks landed arrows leave: a stuck arrow in the ground,
// or a hit mark on a target in its place. Marks lie in world space and scroll away with the ground;
// a hit mark on a moving target keeps its offset from the target's center and rides with it (SS-11).

/**
 * A hit mark: a world spot, or a moving target and the offset from its center (sub-px).
 * @typedef {{x: number, y: number} | {target: import('../core/courseCheck.js').Placed, dx: number, dy: number}} HitMark
 */
export default class ArrowsView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./types.js').ViewContext} ctx
   */
  constructor(scene, { x0, course }) {
    this.scene = scene;
    this.x0 = x0;
    /** Moving targets by key, for marks that ride with them. */
    this.moving = new Map(movingTargets(course.objects).map((o) => [tileKey(o), o]));
    /** Where landed arrows lie, world px, oldest first. */
    this.marks = [];
    /** @type {HitMark[]} where arrows hit targets, oldest first */
    this.hitMarks = [];
    const pool = (n, key) =>
      Array.from({ length: n }, () => scene.add.image(0, 0, key).setVisible(false).setDepth(VIEW.depth.marks));
    this.markImages = pool(VIEW.marks.stuck, 'arrow_stuck');
    this.hitMarkImages = pool(VIEW.marks.hits, 'target_hitmark');
    /** @type {Phaser.GameObjects.Sprite[]} */
    this.arrowSprites = [];
  }

  /** @param {import('../core/engine.js').Event} event */
  onEvent(event) {
    if (event.type === 'arrowLanded') {
      this.marks.push(toWorld(this.x0, event.x, event.y));
      if (this.marks.length > VIEW.marks.stuck) this.marks.shift();
    } else if (event.type === 'targetHit') {
      // The hit replaces the stuck-arrow mark its landing just left.
      this.marks.pop();
      const target = this.moving.get(event.key);
      this.hitMarks.push(target ? { target, dx: event.dx, dy: event.dy } : toWorld(this.x0, event.x, event.y));
      if (this.hitMarks.length > VIEW.marks.hits) this.hitMarks.shift();
    }
  }

  /**
   * @param {import('../core/engine.js').State} state
   * @param {import('./types.js').Frame} frame
   */
  update({ arrows, tick, world }, { view }) {
    while (this.arrowSprites.length < arrows.length)
      this.arrowSprites.push(this.scene.add.sprite(0, 0, 'arrow_flight').setDepth(VIEW.depth.arrows));
    this.arrowSprites.forEach((sprite, i) => {
      const arrow = arrows[i];
      sprite.setVisible(Boolean(arrow));
      if (!arrow) return;
      const at = arrowPosition(arrow);
      const t = arrow.age / arrow.flight;
      sprite.setPosition(this.x0 + at.x / SUB, -at.y / SUB - 4 * VIEW.arcPx * t * (1 - t));
      sprite.setAngle(arrow.side * 90);
    });
    /** @param {Phaser.GameObjects.Image[]} images @param {{x: number, y: number}[]} marks */
    const place = (images, marks) =>
      images.forEach((image, i) => {
        const mark = marks[i];
        image.setVisible(Boolean(mark) && inView(view, mark.y, image.height, 0));
        if (mark) image.setPosition(mark.x, mark.y);
      });
    place(this.markImages, this.marks);
    const clock = { tick, distance: world.distance };
    place(
      this.hitMarkImages,
      this.hitMarks.map((mark) => {
        if (!('target' in mark)) return mark;
        const center = targetCenter(mark.target, clock);
        return toWorld(this.x0, center.x + mark.dx, center.y + mark.dy);
      }),
    );
  }
}
