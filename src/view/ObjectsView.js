import { COURSE, VIEW } from '../config/index.js';
import { objectPosition, tileKey } from '../core/obstacles.js';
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
  spectator: 'char_spectator_cheer',
  herald: 'char_herald_idle',
  banner: 'obstacle_banner',
};

// Every course object, placed once in world space; moving ones follow the engine's distance.
// Collected pickups are hidden and targets passed without a hit are dimmed.
export default class ObjectsView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./types.js').ViewContext} ctx
   */
  constructor(scene, { x0, course }) {
    this.x0 = x0;
    /** @type {{image: Phaser.GameObjects.Image, object: import('../core/courseCheck.js').Placed, moves: boolean}[]} */
    this.items = course.objects.map((object) => {
      const image = scene.add.image(0, 0, ART[object.kind]).setDepth(VIEW.depth.objects);
      const item = { image, object, moves: Boolean(BY_KIND[object.kind].moves) };
      this.place(item, 0);
      return item;
    });
  }

  /** Puts an object where the engine has it at this distance (sub-px). */
  place({ image, object }, distance) {
    const at = objectPosition(object, distance);
    // Centered on its rows, or on the art if that is taller (the rival).
    const middle = Math.max(object.rows * COURSE.tile, image.height) / 2;
    const world = toWorld(this.x0, at.x, at.y);
    image.setPosition(world.x, world.y - middle);
  }

  /**
   * @param {import('../core/engine.js').State} state
   * @param {import('./types.js').Frame} frame
   */
  update({ picked, targetsMissed, world }, { view }) {
    for (const item of this.items) {
      const { image, object } = item;
      if (object.category === 'pickup' && picked.includes(tileKey(object))) {
        image.setVisible(false);
        continue;
      }
      if (item.moves) this.place(item, world.distance);
      const shown = inView(view, image.y, image.height, VIEW.cullMargin);
      image.setVisible(shown);
      if (shown && object.category === 'target') {
        image.setAlpha(targetsMissed.includes(tileKey(object)) ? VIEW.missedAlpha : 1);
      }
    }
  }
}
