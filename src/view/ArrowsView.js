import { VIEW } from '../config/index.js';
import { tileKey } from '../core/obstacles.js';
import { movingTargets, targetCenter } from '../core/targets.js';
import { inView, toWorld } from './camera.js';
import { drawnArrowAt, trailPoints } from './trail.js';

// Arrows in flight (with a drawn arc) and the marks landed arrows leave: a stuck arrow in the ground,
// or a hit mark on a target in its place. Marks lie in world space and scroll away with the ground;
// a hit mark on a moving target keeps its offset from the target's center and rides with it (SS-11).
// SS-18: each arrow in flight draws a short fading trail along the path it has flown.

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
    /** Every arrow's trail, redrawn each frame just under the arrows. */
    this.trails = scene.add.graphics().setDepth(VIEW.depth.arrows - 0.1);
    /** How many trail segments the last frame drew (for tests). */
    this.trailSegments = 0;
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
      const at = drawnArrowAt(arrow, arrow.age, this.x0);
      sprite.setPosition(at.x, at.y);
      sprite.setAngle(arrow.side * 90);
    });
    this.drawTrails(arrows);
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

  /**
   * Each arrow's trail: segments fading from the arrow back towards where it was fired from.
   * @param {import('../core/bow.js').Arrow[]} arrows
   */
  drawTrails(arrows) {
    const { segments, alpha, width, color } = VIEW.juice.trail;
    this.trails.clear();
    this.trailSegments = 0;
    for (const arrow of arrows) {
      const points = trailPoints(arrow, this.x0);
      for (let k = 1; k < points.length; k += 1) {
        this.trails.lineStyle(width, color, (alpha * (segments + 1 - k)) / segments);
        this.trails.lineBetween(points[k - 1].x, points[k - 1].y, points[k].x, points[k].y);
        this.trailSegments += 1;
      }
    }
  }
}
