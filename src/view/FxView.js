import { SUB, VIEW } from '../config/index.js';
import { tileKey } from '../core/obstacles.js';
import { movingTargets, targetCenter } from '../core/targets.js';
import { toWorld } from './camera.js';

// Impact effects, played once from engine events (SS-17): a straw puff where an arrow hits a target,
// a dead-center flash in its place on a dead-center hit, and a mud splash at the rider on entering
// mud. They sit in world space and scroll with the course; one on a moving target rides with it,
// like its hit mark. Each kind has a small pool; when it's used up the oldest playing one is reused.
// Drawn only from events, so a replay shows the same effects.

/** @typedef {'fx_hit' | 'fx_bullseye' | 'fx_splash'} FxKey */

/**
 * Where an effect sits: a world spot, or a moving target and the offset from its center (sub-px).
 * @typedef {{x: number, y: number} | {target: import('../core/courseCheck.js').Placed, dx: number, dy: number}} Spot
 */

/** @typedef {{sprite: Phaser.GameObjects.Sprite, spot: Spot | null, started: number}} Fx */

/** @type {FxKey[]} */
const KEYS = ['fx_hit', 'fx_bullseye', 'fx_splash'];

export default class FxView {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('./types.js').ViewContext} ctx
   */
  constructor(scene, { x0, course }) {
    this.x0 = x0;
    this.moving = new Map(movingTargets(course.objects).map((o) => [tileKey(o), o]));
    /** @type {Record<FxKey, Fx[]>} */
    this.pools = /** @type {any} */ ({});
    for (const key of KEYS) {
      if (!scene.anims.exists(key)) {
        scene.anims.create({
          key,
          frames: scene.anims.generateFrameNumbers(key),
          frameRate: VIEW.fx.frameRate[key],
          repeat: 0,
        });
      }
      this.pools[key] = Array.from({ length: VIEW.fx.pool }, () => {
        const sprite = scene.add.sprite(0, 0, key).setDepth(VIEW.depth.fx).setVisible(false);
        /** @type {Fx} */
        const fx = { sprite, spot: null, started: 0 };
        sprite.on('animationcomplete', () => {
          sprite.setVisible(false);
          fx.spot = null;
        });
        return fx;
      });
    }
    /** Splashes waiting for the next frame, which knows where the rider is. */
    this.splashes = 0;
    /** Every effect started, oldest first, for tests: its key and world spot when it started. */
    this.played = [];
    this.count = 0;
  }

  /** @param {import('../core/engine.js').Event} event */
  onEvent(event) {
    if (event.type === 'targetHit') {
      const target = this.moving.get(event.key);
      const key = event.deadCenter ? 'fx_bullseye' : 'fx_hit';
      this.start(key, target ? { target, dx: event.dx, dy: event.dy } : toWorld(this.x0, event.x, event.y));
    } else if (event.type === 'enteredMud') {
      this.splashes += 1;
    }
  }

  /**
   * Play `key` once at `spot`, on a free sprite or else the oldest playing one.
   * @param {FxKey} key
   * @param {Spot} spot
   */
  start(key, spot) {
    const pool = this.pools[key];
    const fx = pool.find((f) => f.spot === null) ?? pool.reduce((a, b) => (b.started < a.started ? b : a));
    this.count += 1;
    fx.spot = spot;
    fx.started = this.count;
    fx.sprite.setVisible(true).play(key);
    this.played.push({ key, ...('target' in spot ? { target: tileKey(spot.target) } : spot) });
  }

  /**
   * @param {import('../core/engine.js').State} state
   * @param {import('./types.js').Frame} frame
   */
  update({ rider, tick, world }, { scrolled }) {
    for (; this.splashes > 0; this.splashes -= 1) {
      this.start('fx_splash', { x: this.x0 + rider.x / SUB, y: -scrolled });
    }
    const clock = { tick, distance: world.distance };
    for (const key of KEYS) {
      for (const { sprite, spot } of this.pools[key]) {
        if (spot === null) continue;
        if ('target' in spot) {
          const center = targetCenter(spot.target, clock);
          const at = toWorld(this.x0, center.x + spot.dx, center.y + spot.dy);
          sprite.setPosition(at.x, at.y);
        } else sprite.setPosition(spot.x, spot.y);
      }
    }
  }
}
