import { COURSE, VIEW } from '../config/index.js';
import { objectPosition, tileKey } from '../core/obstacles.js';
import { isMovingTarget, targetCenter } from '../core/targets.js';
import { BY_KIND } from '../courses/legend.js';
import { inView, toWorld } from './camera.js';

/** Manifest art for each course object kind. SS-17 swaps in david's art behind the same keys. */
export const ART = {
  hay: 'obstacle_hay',
  fence: 'obstacle_fence',
  barrel: 'obstacle_barrel',
  cart: 'obstacle_cart',
  mud: 'obstacle_mud',
  squire: 'char_squire_walk',
  chicken: 'char_chicken_run',
  pig: 'char_pig_run',
  rival: 'char_rival_gallop',
  arrowBundle: 'arrow_bundle',
  targetLarge: 'target_butt_large',
  targetSmall: 'target_butt_small',
  pennant: 'target_pennant',
  targetSwing: 'target_swing',
  targetCart: 'target_cart',
  // A carried target is a rival rider with a small butt on it (CARRIED_TARGET), both centered on
  // the target (SS-11).
  targetCarried: 'char_rival_gallop',
  spectator: 'char_spectator_cheer',
  herald: 'char_herald_idle',
  banner: 'obstacle_banner',
};

/** The butt drawn on a carried target's rider. */
export const CARRIED_TARGET = 'target_butt_small';

/**
 * @typedef {object} Item
 * @property {Phaser.GameObjects.Image} image
 * @property {Phaser.GameObjects.Image | null} extra a carried target's butt
 * @property {import('../core/courseCheck.js').Placed} object
 * @property {boolean} moves moved every frame
 */

// Every course object, placed in world space; moving obstacles follow the engine's distance and
// moving targets its tick and distance, through the same functions the engine collides and scores
// with. Targets are centered on their center. Collected pickups are hidden and targets passed
// without a hit are dimmed.
export default class ObjectsView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./types.js').ViewContext} ctx
   */
  constructor(scene, { x0, course }) {
    this.x0 = x0;
    /** @type {Item[]} */
    this.items = course.objects.map((object) => {
      const image = scene.add.image(0, 0, ART[object.kind]).setDepth(VIEW.depth.objects);
      const extra =
        object.kind === 'targetCarried' ? scene.add.image(0, 0, CARRIED_TARGET).setDepth(VIEW.depth.objects) : null;
      const item = { image, extra, object, moves: Boolean(BY_KIND[object.kind].moves) };
      this.place(item, { tick: 0, distance: 0 });
      return item;
    });
  }

  /**
   * Puts an object where the engine has it for this tick and distance (sub-px).
   * @param {Item} item
   * @param {import('../core/targets.js').Clock} clock
   */
  place({ image, extra, object }, clock) {
    if (object.category === 'target') {
      const center = targetCenter(object, isMovingTarget(object) ? clock : undefined);
      const world = toWorld(this.x0, center.x, center.y);
      image.setPosition(world.x, world.y);
      extra?.setPosition(world.x, world.y);
      return;
    }
    const at = objectPosition(object, clock.distance);
    // Centered on its rows, or on the art if that is taller (the rival).
    const middle = Math.max(object.rows * COURSE.tile, image.height) / 2;
    const world = toWorld(this.x0, at.x, at.y);
    image.setPosition(world.x, world.y - middle);
  }

  /**
   * @param {import('../core/engine.js').State} state
   * @param {import('./types.js').Frame} frame
   */
  update({ picked, targetsMissed, world, tick }, { view }) {
    const clock = { tick, distance: world.distance };
    for (const item of this.items) {
      const { image, extra, object } = item;
      if (object.category === 'pickup' && picked.includes(tileKey(object))) {
        image.setVisible(false);
        continue;
      }
      if (item.moves) this.place(item, clock);
      const shown = inView(view, image.y, image.height, VIEW.cullMargin);
      image.setVisible(shown);
      extra?.setVisible(shown);
      if (shown && object.category === 'target') {
        const alpha = targetsMissed.includes(tileKey(object)) ? VIEW.missedAlpha : 1;
        image.setAlpha(alpha);
        extra?.setAlpha(alpha);
      }
    }
  }
}
