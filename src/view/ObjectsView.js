import { COURSE, RULES, VIEW } from '../config/index.js';
import { objectPosition, tileKey } from '../core/obstacles.js';
import { isMovingTarget, targetCenter } from '../core/targets.js';
import { BY_KIND } from '../courses/legend.js';
import { inView, toWorld } from './camera.js';
import { crowdLevelUp } from './cheer.js';
import { pick } from './tileHash.js';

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
 * How a kind's strip is driven, creating its loop animation the first time. Kinds with one frame,
 * or with no frame rate in VIEW.objects, stay on frame 0.
 * @param {Phaser.Scene} scene
 * @param {string} kind
 * @returns {'loop' | 'roll' | 'swing' | null}
 */
function animOf(scene, kind) {
  const texture = ART[kind];
  if (scene.textures.get(texture).frameTotal <= 2) return null; // __BASE plus one frame
  if (BY_KIND[kind].moves === 'swing') return 'swing';
  const frameRate = VIEW.objects.frameRate[kind];
  if (!frameRate) return null;
  const key = animKey(kind);
  if (!scene.anims.exists(key)) {
    scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(texture), frameRate, repeat: -1 });
  }
  return ROLLS.has(kind) ? 'roll' : 'loop';
}

/**
 * A swinging target's frame for this tick: the strip spread evenly over one swing period from its
 * phase, each frame centered on its point of the swing. With 4 frames: 1 at the middle moving up the
 * course, 2 at the far end up the course, 3 at the middle moving back, 4 at the near end.
 * @param {number} tick
 * @param {number} phase
 * @param {number} frames
 */
export function swingFrame(tick, phase, frames) {
  const period = RULES.targets.swing.periodTicks;
  return Math.floor((((tick + phase) % period) * 2 * frames + period) / (2 * period)) % frames;
}

/**
 * True for a verge object drawn facing left (VIEW.objects.facesLeft) standing left of the trail, so
 * it is mirrored to face the trail.
 * @param {{kind: string, col: number}} object
 */
export function facesTrailMirrored({ kind, col }) {
  return VIEW.objects.facesLeft.includes(kind) && col < (COURSE.columns - 1) / 2;
}

/** How a kind's strip is driven (SS-17): a loop, a loop while it moves, or its swing. */
const ROLLS = new Set(['targetCart']);

/** Animation key for a kind's loop. @param {string} kind */
export const animKey = (kind) => `obj_${kind}`;

/**
 * @typedef {object} Item
 * @property {Phaser.GameObjects.Sprite} image
 * @property {Phaser.GameObjects.Image | null} extra a carried target's butt
 * @property {import('../core/courseCheck.js').Placed} object
 * @property {boolean} moves moved every frame
 * @property {'loop' | 'roll' | 'swing' | null} anim how its strip is driven
 * @property {number} [lastX] last drawn position, to tell whether a rolling cart moved
 * @property {number} [lastY]
 */

// Every course object, placed in world space; moving obstacles follow the engine's distance and
// moving targets its tick and distance, through the same functions the engine collides and scores
// with. Targets are centered on their center. Collected pickups are hidden and targets passed
// without a hit are dimmed.
//
// Strips (SS-17): characters loop at their kind's frame rate, each from a start frame picked by its
// tile so a crowd doesn't move in step; a target cart's wheels turn only while it rolls; a swinging
// target shows the frame for its point in the swing (frame 0 at phase 0), the same clock the engine
// scores with. Chickens and pigs running right-to-left are mirrored. Loops stop once the run is
// finished. None of this moves anything.
// SS-18: a crowd level-up makes the spectators cheer faster for a moment.
export default class ObjectsView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./types.js').ViewContext} ctx
   */
  constructor(scene, { x0, course }) {
    this.x0 = x0;
    /** @type {Item[]} */
    this.items = course.objects.map((object) => {
      const { moves } = BY_KIND[object.kind];
      const image = scene.add.sprite(0, 0, ART[object.kind]).setDepth(VIEW.depth.objects);
      if (moves === 'cross') image.setFlipX((object.dir ?? 1) < 0);
      else if (facesTrailMirrored(object)) image.setFlipX(true);
      const extra =
        object.kind === 'targetCarried' ? scene.add.image(0, 0, CARRIED_TARGET).setDepth(VIEW.depth.objects) : null;
      /** @type {Item} */
      const item = { image, extra, object, moves: Boolean(moves), anim: animOf(scene, object.kind) };
      if (item.anim === 'loop') {
        const frames = scene.anims.get(animKey(object.kind)).frames.length;
        image.play({ key: animKey(object.kind), startFrame: pick(tileKey(object), 0, frames) });
      }
      this.place(item, { tick: 0, distance: 0 });
      return item;
    });
    this.stopped = false;
    /** Scene time until which the spectators cheer faster (SS-18). */
    this.cheerUntil = -Infinity;
  }

  /**
   * @param {import('../core/engine.js').Event} event
   * @param {number} now scene time, ms
   */
  onEvent(event, now) {
    if (crowdLevelUp(event)) this.cheerUntil = now + VIEW.juice.cheer.ms;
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
   * Moves a strip that follows the engine: the swing's frame, or a cart's wheels while it rolls.
   * @param {Item} item
   * @param {number} tick
   */
  animate(item, tick) {
    const { image, object, anim } = item;
    if (anim === 'swing') {
      image.setFrame(swingFrame(tick, object.phase ?? 0, image.texture.frameTotal - 1));
    } else if (anim === 'roll' && !this.stopped) {
      const rolling = image.x !== item.lastX || image.y !== item.lastY;
      if (rolling && !image.anims.isPlaying) {
        // Pick the wheels up where they stopped.
        if (image.anims.currentAnim) image.anims.resume();
        else image.play(animKey(object.kind));
      } else if (!rolling && image.anims.isPlaying) image.anims.pause();
      item.lastX = image.x;
      item.lastY = image.y;
    }
  }

  /**
   * @param {import('../core/engine.js').State} state
   * @param {import('./types.js').Frame} frame
   */
  update({ picked, targetsMissed, world, tick, finished }, { view, now }) {
    const clock = { tick, distance: world.distance };
    const cheer = now < this.cheerUntil ? VIEW.juice.cheer.rateScale : 1;
    // Past the finish line the loops stop where they are, like the rider's strip.
    if (finished && !this.stopped) {
      this.stopped = true;
      for (const { image } of this.items) if (image.anims.isPlaying) image.anims.pause();
    }
    for (const item of this.items) {
      const { image, extra, object } = item;
      if (object.category === 'pickup' && picked.includes(tileKey(object))) {
        image.setVisible(false);
        continue;
      }
      if (item.moves) this.place(item, clock);
      if (object.kind === 'spectator') image.anims.timeScale = cheer;
      const shown = inView(view, image.y, image.height, VIEW.cullMargin);
      image.setVisible(shown);
      extra?.setVisible(shown);
      if (shown) this.animate(item, tick);
      if (shown && object.category === 'target') {
        const alpha = targetsMissed.includes(tileKey(object)) ? VIEW.missedAlpha : 1;
        image.setAlpha(alpha);
        extra?.setAlpha(alpha);
      }
    }
  }
}
