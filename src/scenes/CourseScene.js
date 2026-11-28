import Phaser from 'phaser';
import { COURSE, DEBUG, RULES, SUB, trailColumnRange } from '../config/index.js';
import { buildCourse } from '../core/course.js';
import { INPUT, createState, step } from '../core/engine.js';
import { currentLayout } from '../layout/layout.js';
import { createFixedStep } from '../util/fixedStep.js';
import { dayFrom } from '../util/runFlow.js';
import { addSceneLabel } from './sceneLabel.js';

// Stub course on the SS-3 engine: the ground and the day's built course (SS-4) scroll by the engine's
// distance, and the placeholder rider steers, changes pace and jumps. Nothing collides yet. The
// keyboard mapping and drawing here are temporary; SS-8 adds the real input layer, rendering and camera.

/** Placeholder art for each course object kind. SS-8 replaces it. */
const ART = {
  hay: 'obstacle_hay',
  fence: 'obstacle_fence',
  barrel: 'obstacle_barrel',
  cart: 'obstacle_cart',
  mud: 'obstacle_mud',
  arrowBundle: 'arrow_bundle',
  targetLarge: 'target_butt_large',
  targetSmall: 'target_butt_small',
  spectator: 'char_spectator_cheer',
  herald: 'char_herald_idle',
  banner: 'obstacle_banner',
};

/**
 * Temporary key mapping (Phaser key names) to input bits. SS-8 replaces it.
 * @type {[string, number][]}
 */
const KEYS = [
  ['A', INPUT.STEER_LEFT],
  ['LEFT', INPUT.STEER_LEFT],
  ['D', INPUT.STEER_RIGHT],
  ['RIGHT', INPUT.STEER_RIGHT],
  ['W', INPUT.SPUR],
  ['UP', INPUT.SPUR],
  ['S', INPUT.REIN],
  ['DOWN', INPUT.REIN],
  ['SPACE', INPUT.JUMP],
];

export default class CourseScene extends Phaser.Scene {
  constructor() {
    super('Course');
  }

  /** @param {{day?: number}} [data] */
  init(data) {
    this.day = dayFrom(data);
    this.pauseOpen = false;
    // A new seed per course until the tournament owns the run seed (SS-12).
    this.seed = Date.now() >>> 0;
    this.engine = createState(this.seed);
    this.course = buildCourse(this.day, this.seed);
    /** @type {{image: Phaser.GameObjects.Image, row: number, rows: number}[]} */
    this.objects = [];
    this.fixedStep = createFixedStep();
  }

  create() {
    const { course } = currentLayout();
    const { tile, width } = COURSE;
    const { first, last } = trailColumnRange();
    const height = this.scale.height;
    const x0 = course.playfield.x;

    this.grass = this.add.tileSprite(x0, 0, width, height, 'tile_grass', 0).setOrigin(0);
    this.trail = this.add
      .tileSprite(x0 + first * tile, 0, (last - first + 1) * tile, height, 'tile_trail', 0)
      .setOrigin(0);
    this.vergeLeft = this.add.tileSprite(x0 + (first - 1) * tile, 0, tile, height, 'tile_verge_left').setOrigin(0);
    this.vergeRight = this.add.tileSprite(x0 + (last + 1) * tile, 0, tile, height, 'tile_verge_right').setOrigin(0);
    this.grounds = [this.grass, this.trail, this.vergeLeft, this.vergeRight];

    const colX = (col) => x0 + col * tile + tile / 2;
    this.objects = this.course.objects.map(({ kind, col, row, rows }) => ({
      image: this.add.image(colX(col), 0, ART[kind]).setVisible(false),
      row,
      rows,
    }));

    if (!this.anims.exists('rider_gallop')) {
      this.anims.create({
        key: 'rider_gallop',
        frames: this.anims.generateFrameNumbers('rider_archer_gallop'),
        frameRate: 10,
        repeat: -1,
      });
    }
    this.riderY = course.rider.y;
    this.rider = this.add.sprite(colX(first + 1), this.riderY, 'rider_archer_gallop').play('rider_gallop');

    const keyboard = this.input.keyboard;
    this.keys = KEYS.map(([name, bit]) => ({ key: keyboard.addKey(name), bit }));
    // Presses since the last tick, so a tap shorter than a tick still reaches the engine.
    this.tapped = 0;
    for (const { key, bit } of this.keys) key.on('down', () => (this.tapped |= bit));

    // Dev builds show the pace at the playfield's top-left, clear of the HUD panels (no HUD for it yet).
    const label = addSceneLabel(this);
    this.paceLabel = label
      ? this.add
          .text(x0 + 4, 4, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ffffff',
            backgroundColor: '#000000',
          })
          .setDepth(label.depth)
      : null;
    this.draw();

    this.scene.launch('UI', { day: this.day });
    this.input.keyboard.on('keydown-ESC', () => this.openPause());
    if (DEBUG.enabled) {
      this.input.keyboard.on(`keydown-${DEBUG.keys.endCourse}`, () => this.endCourse());
      this.input.keyboard.on(`keydown-${DEBUG.keys.gameOver}`, () => this.gameOver());
    }
  }

  update(_time, delta) {
    const held = this.keys.reduce((bits, { key, bit }) => (key.isDown ? bits | bit : bits), 0);
    for (let ticks = this.fixedStep.advance(delta); ticks > 0; ticks -= 1) {
      this.engine = step(this.engine, held | this.tapped).state;
      this.tapped = 0;
    }
    this.draw();
  }

  /** Place everything from the engine state. */
  draw() {
    const { rider, world } = this.engine;
    const scrolled = world.distance / SUB;
    for (const ground of this.grounds) ground.tilePositionY = -scrolled;
    // Row r of the course reaches the rider once the distance is r tiles.
    const height = this.scale.height;
    const { tile } = COURSE;
    for (const { image, row, rows } of this.objects) {
      image.y = this.riderY - ((row + rows / 2) * tile - scrolled);
      image.setVisible(image.y > -image.height && image.y < height + image.height);
    }
    const lift = rider.height / SUB;
    this.rider.x = currentLayout().course.playfield.x + rider.x / SUB;
    this.rider.y = this.riderY - lift;
    this.rider.setScale(1 + lift / (4 * RULES.jump.peakHeight));
    this.paceLabel?.setText(rider.pace.toUpperCase());
  }

  openPause() {
    if (this.pauseOpen) return;
    this.pauseOpen = true;
    this.scene.pause();
    this.scene.pause('UI');
    this.scene.launch('Pause');
  }

  /** Called by Pause once it is closing. */
  closePause() {
    this.pauseOpen = false;
    this.fixedStep.reset();
    this.scene.resume('UI');
    this.scene.resume();
  }

  /** Stops this course and its HUD, then starts `next`. */
  leave(next, data) {
    this.scene.stop('UI');
    this.scene.start(next, data);
  }

  endCourse() {
    this.leave('BonusRange', { day: this.day });
  }

  gameOver() {
    this.leave('GameOver', { won: false });
  }
}
